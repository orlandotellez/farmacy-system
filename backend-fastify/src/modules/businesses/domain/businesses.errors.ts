// Errors and codes of the businesses module: managing a branch, store listing access, duplicated
// store name inside a business, an archived store and the archived primary store.

import { AppError } from "@/core/errors/AppError"

export const STORE_MANAGE_FORBIDDEN_CODE = "STORE_MANAGE_FORBIDDEN"
export const STORE_MANAGE_FORBIDDEN_MESSAGE =
  "Solo el administrador de la sucursal principal puede gestionar sucursales"
export const STORE_ACCESS_DENIED_CODE = "STORE_ACCESS_DENIED"
export const STORE_ACCESS_DENIED_MESSAGE = "No tenés acceso a esa sucursal."
export const STORE_NAME_TAKEN_CODE = "STORE_NAME_TAKEN"
export const STORE_NAME_TAKEN_MESSAGE = "A store with this name already exists"
export const STORE_ARCHIVED_CODE = "STORE_ARCHIVED"
export const STORE_ARCHIVED_MESSAGE =
  "Esta sucursal está archivada: no se puede vender, abrir caja ni editar. Su historial sigue disponible."
export const STORE_PRIMARY_ARCHIVE_FORBIDDEN_CODE = "STORE_PRIMARY_ARCHIVE_FORBIDDEN"
export const STORE_PRIMARY_ARCHIVE_FORBIDDEN_MESSAGE =
  "No se puede archivar la sucursal principal del negocio: el negocio perdería su identidad y su licencia"

export class StoreManageForbiddenError extends AppError {
  constructor() {
    super(STORE_MANAGE_FORBIDDEN_MESSAGE, 403, STORE_MANAGE_FORBIDDEN_CODE)
  }
}

export class StoreAccessDeniedError extends AppError {
  constructor() {
    super(STORE_ACCESS_DENIED_MESSAGE, 403, STORE_ACCESS_DENIED_CODE)
  }
}

export class StoreNameTakenError extends AppError {
  constructor() {
    super(STORE_NAME_TAKEN_MESSAGE, 409, STORE_NAME_TAKEN_CODE)
  }
}

export class StoreArchivedError extends AppError {
  constructor() {
    super(STORE_ARCHIVED_MESSAGE, 403, STORE_ARCHIVED_CODE)
  }
}

export class StorePrimaryArchiveForbiddenError extends AppError {
  constructor() {
    super(STORE_PRIMARY_ARCHIVE_FORBIDDEN_MESSAGE, 409, STORE_PRIMARY_ARCHIVE_FORBIDDEN_CODE)
  }
}
