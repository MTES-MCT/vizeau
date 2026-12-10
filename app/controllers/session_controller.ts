import type { HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/auth'
import { errors as limiterErrors } from '@adonisjs/limiter'
import { EventLoggerService } from '#services/event_logger_service'
import { LoginService } from '#services/login_service'
import { loginValidator } from '#validators/session'
import AccountDisabledException from '#exceptions/account_disabled_exception'
import { inject } from '@adonisjs/core'

const redirectAfterLogin = '/accueil'

// Définition centralisée des noms d'événements pour ce contrôleur
const EVENTS = {
  LOG_BACK: { name: 'session_log_back' },
  LOGIN: { name: 'session_login' },
}

@inject()
export default class SessionController {
  constructor(
    public eventLogger: EventLoggerService,
    public loginService: LoginService
  ) {}

  async index({ inertia, auth, response }: HttpContext) {
    // Try to authenticate via an existing session.
    try {
      const user = await auth.use('web').authenticate()

      // Session ou jeton « Se souvenir de moi » d'un compte désactivé depuis : on la ferme
      if (user.disabledAt) {
        await auth.use('web').logout()
        return inertia.render('login', {})
      }

      this.eventLogger.logEvent({ userId: user.id, ...EVENTS.LOG_BACK })

      return response.redirect(redirectAfterLogin)
    } catch (error) {
      // If authentication fails, just render the login view
      if (
        error instanceof errors.E_UNAUTHORIZED_ACCESS ||
        (error as { code?: string }).code === errors.E_UNAUTHORIZED_ACCESS.code
      ) {
        return inertia.render('login', {})
      }

      // Other errors must be thrown
      throw error
    }
  }

  async store({ auth, request, response, session }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)

    try {
      const user = await this.loginService.attempt(email, password, request.ip())
      this.eventLogger.logEvent({ userId: user.id, ...EVENTS.LOGIN })
      await auth.use('web').login(user, !!request.input('remember_me'))

      // Renvoie vers la page demandée avant la redirection vers /login (mémorisée par le
      // middleware d'auth), ou vers l'accueil à défaut.
      return response.redirect().toIntendedRoute('accueil')
    } catch (error) {
      if (error instanceof errors.E_INVALID_CREDENTIALS) {
        session.flash('error', {
          message: error.message,
          code: error.code,
          context: 'login',
        })
        return response.redirect().back()
      }

      if (error instanceof AccountDisabledException) {
        session.flash('error', {
          message: error.message,
          code: error.code,
          context: 'login',
        })
        return response.redirect().back()
      }

      if (error instanceof limiterErrors.E_TOO_MANY_REQUESTS) {
        const minutes = Math.ceil(error.response.availableIn / 60)
        session.flash('error', {
          message: `Trop de tentatives de connexion. Veuillez réessayer dans ${minutes} minute${minutes > 1 ? 's' : ''}.`,
          code: error.code,
          context: 'login',
        })
        return response.redirect().back()
      }

      throw error
    }
  }

  // Route publique : protégée par le middleware d'auth, un utilisateur dont la session a expiré
  // serait renvoyé vers /login, puis déconnecté dès sa reconnexion (URL mémorisée).
  async delete({ auth, response }: HttpContext) {
    const guard = auth.use('web')
    if (await guard.check()) {
      this.eventLogger.logEvent({ userId: guard.getUserOrFail().id, name: 'session_logout' })
      await guard.logout()
    }
    return response.redirect('/')
  }
}
