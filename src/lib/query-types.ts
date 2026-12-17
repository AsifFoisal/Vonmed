/** Shared filter shapes for paged dashboard queries. */
export interface PagedQuery {
  page: number;
  limit: number;
  [key: string]: string | number | undefined;
}

export interface AdminDoctorQuery extends PagedQuery {
  status?: string;
  search?: string;
  date?: string;
  role?: string;
}

export type PaymentQuery = PagedQuery;
