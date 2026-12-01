import app from '@adonisjs/core/services/app'
import { errors as authErrors } from '@adonisjs/auth'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import type { StatusPageRange, StatusPageRenderer } from '@adonisjs/core/types/http'

/**
 * Les erreurs créées en natif (DuckDB par exemple) ont une pile qui ne contient que leur message,
 * sans aucune ligne « at … ». youch, qui affiche la page d'erreur en mode debug, prend alors
 * chaque ligne du message pour une frame : une ligne comme le « ^ » des erreurs SQL de DuckDB
 * donne une frame sans fichier, et le rendu plante en masquant l'erreur d'origine.
 * On ne garde que la première ligne de ces piles : le message complet reste affiché par youch.
 * Appelé après report(), le log conserve la pile d'origine.
 */
function stripFramelessStack(error: unknown) {
  if (!(error instanceof Error) || typeof error.stack !== 'string') return
  if (/^\s+at /m.test(error.stack)) return

  error.stack = error.stack.split('\n', 1)[0]
}

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * Status pages are used to display a custom HTML pages for certain error
   * codes. You might want to enable them in production only, but feel
   * free to enable them in development as well.
   */
  protected renderStatusPages = app.inProduction

  /**
   * Status pages is a collection of error code range and a callback
   * to return the HTML contents to send as a response.
   */
  protected statusPages: Record<StatusPageRange, StatusPageRenderer> = {
    '404': (error, { inertia }) => inertia.render('errors/not_found', { error }),
    '500..599': (error, { inertia }) => inertia.render('errors/server_error', { error }),
  }

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (this.isDebuggingEnabled(ctx)) {
      stripFramelessStack(error)
    }

    const result = await super.handle(error, ctx)

    // Sans session, le renderer d'auth mémorise l'URL demandée pour y renvoyer après connexion.
    // Il exclut les requêtes Inertia, mais pas les fetch() du front (JSON, exports) : on ne la
    // garde que pour une navigation du navigateur, sinon l'utilisateur atterrirait sur du JSON.
    const fetchMode = ctx.request.header('sec-fetch-mode')
    if (
      error instanceof authErrors.E_UNAUTHORIZED_ACCESS &&
      fetchMode &&
      fetchMode !== 'navigate'
    ) {
      ctx.session.clearIntendedUrl()
    }

    return result
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
