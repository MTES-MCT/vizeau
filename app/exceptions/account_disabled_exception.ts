import { Exception } from '@adonisjs/core/exceptions'

// Levée à la connexion d'un compte désactivé (voir la commande user:disable)
export default class AccountDisabledException extends Exception {
  static status = 403
  static code = 'E_ACCOUNT_DISABLED'
  static message = 'Ce compte est désactivé'
}
