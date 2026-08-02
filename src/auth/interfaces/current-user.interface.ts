// Lo que auth-ms devuelve en 'auth.verify.user'. Espeja JwtPayload de auth-ms:
// si cambia allá, hay que cambiarlo acá (no se comparte código entre servicios).
export interface CurrentUser {
  id: string;
  email: string;
  name: string;
}
