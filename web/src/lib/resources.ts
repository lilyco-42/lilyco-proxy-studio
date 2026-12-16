type Resource = { name: string; description: string; href: string; login_path: string; logout_page: string };

type ResourceCatalog = {
  title: string;
  account_title: string;
  account_pending: string;
  account_ready: string;
  account_guest: string;
  account_error: string;
  sign_in: string;
  open: string;
  items: Resource[];
};

declare const __RESOURCE_CATALOG__: ResourceCatalog;

export const resourcesCatalog = __RESOURCE_CATALOG__;
