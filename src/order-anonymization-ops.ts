import type {
  CustomerAnonymizationJob,
  OrderOps,
} from "@cmssy/ai-tools";

import type { CmssyApi } from "./graphql-client.js";
import {
  ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY,
  ANONYMIZE_ORDER_MUTATION,
  CANCEL_CUSTOMER_ANONYMIZATION_MUTATION,
  CUSTOMER_ANONYMIZATION_JOB_QUERY,
  DELETE_JUNK_ORDER_MUTATION,
  LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY,
  RESUME_CUSTOMER_ANONYMIZATION_MUTATION,
  START_CUSTOMER_ANONYMIZATION_MUTATION,
} from "./order-anonymization-queries.js";

type OrderAnonymizationOps = Pick<
  OrderOps,
  | "anonymize"
  | "deleteJunk"
  | "startCustomerAnonymization"
  | "customerAnonymizationJob"
  | "activeCustomerAnonymizationJob"
  | "latestCustomerAnonymizationJob"
  | "cancelCustomerAnonymization"
  | "resumeCustomerAnonymization"
>;

export function orderAnonymizationOps(
  client: CmssyApi,
): OrderAnonymizationOps {
  return {
    anonymize: async (orderId) => {
      const res = await client.query<{
        order: { anonymize: { id: string; orderNumber?: number | null } };
      }>(ANONYMIZE_ORDER_MUTATION, { orderId });
      const o = res.order.anonymize;
      return { id: o.id, orderNumber: o.orderNumber ?? null };
    },
    deleteJunk: async (orderId) => {
      const res = await client.query<{ order: { deleteJunk: string } }>(
        DELETE_JUNK_ORDER_MUTATION,
        { orderId },
      );
      return res.order.deleteJunk;
    },
    startCustomerAnonymization: async (customerId) => {
      const res = await client.query<{
        order: { startCustomerAnonymization: CustomerAnonymizationJob };
      }>(START_CUSTOMER_ANONYMIZATION_MUTATION, { customerId });
      return res.order.startCustomerAnonymization;
    },
    customerAnonymizationJob: async (id) => {
      const res = await client.query<{
        order: { customerAnonymizationJob: CustomerAnonymizationJob | null };
      }>(CUSTOMER_ANONYMIZATION_JOB_QUERY, { id });
      return res.order.customerAnonymizationJob;
    },
    activeCustomerAnonymizationJob: async (customerId) => {
      const res = await client.query<{
        order: {
          activeCustomerAnonymizationJob: CustomerAnonymizationJob | null;
        };
      }>(ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY, { customerId });
      return res.order.activeCustomerAnonymizationJob;
    },
    latestCustomerAnonymizationJob: async (customerId) => {
      const res = await client.query<{
        order: {
          latestCustomerAnonymizationJob: CustomerAnonymizationJob | null;
        };
      }>(LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY, { customerId });
      return res.order.latestCustomerAnonymizationJob;
    },
    cancelCustomerAnonymization: async (id) => {
      const res = await client.query<{
        order: { cancelCustomerAnonymization: CustomerAnonymizationJob };
      }>(CANCEL_CUSTOMER_ANONYMIZATION_MUTATION, { id });
      return res.order.cancelCustomerAnonymization;
    },
    resumeCustomerAnonymization: async (id) => {
      const res = await client.query<{
        order: { resumeCustomerAnonymization: CustomerAnonymizationJob };
      }>(RESUME_CUSTOMER_ANONYMIZATION_MUTATION, { id });
      return res.order.resumeCustomerAnonymization;
    },
  };
}
