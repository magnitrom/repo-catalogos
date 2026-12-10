import { FixedClock, NOW } from '../../auth/application/auth.test-doubles';
import { ProductSortField, SortOrder } from '../../common/enums';
import {
  DuplicateUpcCodeError,
  ProductNotFoundError,
  SubCategoryMismatchError,
  UnknownCategoryError,
  UnknownSubCategoryError,
  UpcCodeImmutableError,
} from '../domain/products.errors';
import { InvalidUpcCodeError } from '../domain/upc-code';
import { CreateProduct } from './create-product.use-case';
import { DeleteProduct } from './delete-product.use-case';
import { GetProduct } from './get-product.use-case';
import { ListProducts } from './list-products.use-case';
import { ADDED_AT, InMemoryCatalog, InMemoryProductRepository } from './products.test-doubles';
import { UpdateProduct } from './update-product.use-case';

const ADMIN = { username: 'admin@prueba.local' };
const UPC = '010433218194';
const OTHER_UPC = '731135748917';

function setup() {
  const catalog = new InMemoryCatalog();
  const repo = new InMemoryProductRepository(catalog);
  const clock = new FixedClock();
  return {
    repo,
    create: new CreateProduct(repo, catalog, clock),
    update: new UpdateProduct(repo, catalog, clock),
    get: new GetProduct(repo),
    list: new ListProducts(repo),
    remove: new DeleteProduct(repo),
  };
}

const input = { upcCode: UPC, categoryCode: 'BEB', subCategoryCode: 'BEB-AGU' };

describe('CreateProduct', () => {
  it('guarda la auditoría del servidor y deriva la categoría', async () => {
    const { create } = setup();
    const product = await create.execute(ADMIN, { ...input, upcDescription: 'Agua' });
    expect(product).toMatchObject({
      upcCode: UPC,
      upcDescription: 'Agua',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
      dateAdded: NOW,
      updatedDate: NOW,
      addedBy: ADMIN.username,
      modifiedBy: ADMIN.username,
    });
  });

  it('guarda una descripción de solo espacios como null', async () => {
    const { create } = setup();
    const product = await create.execute(ADMIN, { ...input, upcDescription: '   ' });
    expect(product.upcDescription).toBeNull();
  });

  it('rechaza un UPC que no tiene 12 dígitos', async () => {
    const { create } = setup();
    await expect(create.execute(ADMIN, { ...input, upcCode: '10433218194' })).rejects.toThrow(
      InvalidUpcCodeError,
    );
  });

  it('rechaza un UPC repetido con el campo upcCode', async () => {
    const { create, repo } = setup();
    repo.seed({ upcCode: UPC });
    const error = await create.execute(ADMIN, input).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DuplicateUpcCodeError);
    expect(error).toMatchObject({ field: 'upcCode' });
  });

  it('propaga el UPC repetido que detecta la base si dos altas compiten', async () => {
    const { create, repo } = setup();
    repo.failNextCreateAsDuplicate = true;
    await expect(create.execute(ADMIN, input)).rejects.toThrow(DuplicateUpcCodeError);
  });

  it('rechaza una categoría inexistente', async () => {
    const { create } = setup();
    const error = await create
      .execute(ADMIN, { ...input, categoryCode: 'ZZZ' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UnknownCategoryError);
    expect(error).toMatchObject({ field: 'categoryCode' });
  });

  it('rechaza una subcategoría inexistente', async () => {
    const { create } = setup();
    const error = await create
      .execute(ADMIN, { ...input, subCategoryCode: 'BEB-ZZZ' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UnknownSubCategoryError);
    expect(error).toMatchObject({ field: 'subCategoryCode' });
  });

  it('rechaza una subcategoría de otra categoría', async () => {
    const { create } = setup();
    const error = await create
      .execute(ADMIN, { ...input, subCategoryCode: 'LAC-LEC' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SubCategoryMismatchError);
    expect(error).toMatchObject({ field: 'subCategoryCode' });
  });

  it('valida las referencias antes que el UPC repetido', async () => {
    const { create, repo } = setup();
    repo.seed({ upcCode: UPC });
    await expect(create.execute(ADMIN, { ...input, categoryCode: 'ZZZ' })).rejects.toThrow(
      UnknownCategoryError,
    );
  });
});

describe('UpdateProduct.replace', () => {
  it('responde 404 si el producto no existe', async () => {
    const { update } = setup();
    await expect(update.replace(ADMIN, 99, input)).rejects.toThrow(ProductNotFoundError);
  });

  it('acepta el mismo UPC y conserva la auditoría de alta', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC, upcDescription: 'Antes' });
    const product = await update.replace(ADMIN, seeded.id, {
      ...input,
      subCategoryCode: 'BEB-JUG',
    });
    expect(product).toMatchObject({
      upcCode: UPC,
      upcDescription: null,
      subCategoryCode: 'BEB-JUG',
      dateAdded: ADDED_AT,
      addedBy: 'carga@prueba.local',
      updatedDate: NOW,
      modifiedBy: ADMIN.username,
    });
  });

  it('rechaza otro UPC aunque ese UPC ya exista en otro producto', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    repo.seed({ upcCode: OTHER_UPC });
    const error = await update
      .replace(ADMIN, seeded.id, { ...input, upcCode: OTHER_UPC })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UpcCodeImmutableError);
    expect(error).toMatchObject({ field: 'upcCode' });
  });

  it('rechaza una subcategoría de otra categoría', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    await expect(
      update.replace(ADMIN, seeded.id, { ...input, subCategoryCode: 'LAC-LEC' }),
    ).rejects.toThrow(SubCategoryMismatchError);
  });
});

describe('UpdateProduct.patch', () => {
  it('devuelve el producto sin tocar la auditoría si no hay cambios', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    const product = await update.patch(ADMIN, seeded.id, {});
    expect(product).toEqual(seeded);
  });

  it('trata el mismo UPC solo como un PATCH sin cambios', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    const product = await update.patch(ADMIN, seeded.id, { upcCode: UPC });
    expect(product).toEqual(seeded);
  });

  it('rechaza otro UPC', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    await expect(update.patch(ADMIN, seeded.id, { upcCode: OTHER_UPC })).rejects.toThrow(
      UpcCodeImmutableError,
    );
  });

  it('rechaza cambiar solo la categoría si la subcategoría actual no le pertenece', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    await expect(update.patch(ADMIN, seeded.id, { categoryCode: 'LAC' })).rejects.toThrow(
      SubCategoryMismatchError,
    );
  });

  it('acepta cambiar solo la subcategoría dentro de la categoría actual', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    const product = await update.patch(ADMIN, seeded.id, { subCategoryCode: 'BEB-JUG' });
    expect(product).toMatchObject({
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-JUG',
      updatedDate: NOW,
      modifiedBy: ADMIN.username,
    });
  });

  it('rechaza cambiar solo la subcategoría a una de otra categoría', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    await expect(update.patch(ADMIN, seeded.id, { subCategoryCode: 'LAC-LEC' })).rejects.toThrow(
      SubCategoryMismatchError,
    );
  });

  it('cambia categoría y subcategoría juntas', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    const product = await update.patch(ADMIN, seeded.id, {
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-LEC',
    });
    expect(product).toMatchObject({ categoryCode: 'LAC', subCategoryCode: 'LAC-LEC' });
  });

  it('borra la descripción con null y conserva lo demás', async () => {
    const { update, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC, upcDescription: 'Antes' });
    const product = await update.patch(ADMIN, seeded.id, { upcDescription: null });
    expect(product).toMatchObject({
      upcDescription: null,
      subCategoryCode: 'BEB-AGU',
      dateAdded: ADDED_AT,
      updatedDate: NOW,
      modifiedBy: ADMIN.username,
    });
  });

  it('responde 404 antes que cualquier otra regla', async () => {
    const { update } = setup();
    await expect(update.patch(ADMIN, 99, { upcCode: OTHER_UPC })).rejects.toThrow(
      ProductNotFoundError,
    );
  });
});

describe('GetProduct, ListProducts y DeleteProduct', () => {
  it('lista pasando al repositorio la búsqueda parseada, los filtros y la página', async () => {
    const { list, repo } = setup();
    const page = {
      page: 2,
      pageSize: 5,
      sort: ProductSortField.UpdatedDate,
      order: SortOrder.Desc,
    };
    await list.execute({ q: ' 0104 ', categoryCode: 'BEB', subCategoryCode: 'BEB-AGU', page });
    expect(repo.lastListQuery).toEqual({
      search: { text: '0104', upcDigits: '0104' },
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
      page,
    });
  });

  it('obtiene un producto por id', async () => {
    const { get, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    await expect(get.execute(seeded.id)).resolves.toEqual(seeded);
  });

  it('responde 404 al obtener un producto inexistente', async () => {
    const { get } = setup();
    await expect(get.execute(99)).rejects.toThrow(ProductNotFoundError);
  });

  it('elimina un producto', async () => {
    const { remove, repo } = setup();
    const seeded = repo.seed({ upcCode: UPC });
    await remove.execute(seeded.id);
    expect(repo.products).toHaveLength(0);
  });

  it('responde 404 al eliminar un producto inexistente', async () => {
    const { remove } = setup();
    await expect(remove.execute(99)).rejects.toThrow(ProductNotFoundError);
  });
});
