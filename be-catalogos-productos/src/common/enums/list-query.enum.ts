/** Sentido del orden de un listado. */
export enum SortOrder {
  Asc = 'asc',
  Desc = 'desc',
}

/** Columnas por las que se puede ordenar `GET /products`. */
export enum ProductSortField {
  Id = 'id',
  UpcCode = 'upcCode',
  UpcDescription = 'upcDescription',
  CategoryCode = 'categoryCode',
  SubCategoryCode = 'subCategoryCode',
  DateAdded = 'dateAdded',
  UpdatedDate = 'updatedDate',
  AddedBy = 'addedBy',
  ModifiedBy = 'modifiedBy',
}

/** Columnas por las que se puede ordenar `GET /users`. */
export enum UserSortField {
  Id = 'id',
  Username = 'username',
  Role = 'role',
  Active = 'active',
  CreatedAt = 'createdAt',
}

/** Parámetros de query de los listados; nombran el campo en `details`. */
export enum ListQueryParam {
  Page = 'page',
  PageSize = 'pageSize',
  Q = 'q',
  Sort = 'sort',
  Order = 'order',
  CategoryCode = 'categoryCode',
  SubCategoryCode = 'subCategoryCode',
  Role = 'role',
  Active = 'active',
  Outcome = 'outcome',
}
