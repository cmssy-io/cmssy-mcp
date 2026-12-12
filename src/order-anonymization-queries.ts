const CUSTOMER_ANONYMIZATION_JOB_FIELDS = `
  id
  customerId
  status
  total
  processed
  anonymized
  skippedCount
  skipped { orderId orderNumber }
  error
  failureReason
  resumable
  createdAt
  finishedAt
`;

export const ANONYMIZE_ORDER_MUTATION = `
  mutation AnonymizeOrder($orderId: ID!) {
    order { anonymize(orderId: $orderId) { id orderNumber } }
  }
`;

export const DELETE_JUNK_ORDER_MUTATION = `
  mutation DeleteJunkOrder($orderId: ID!) {
    order { deleteJunk(orderId: $orderId) }
  }
`;

export const START_CUSTOMER_ANONYMIZATION_MUTATION = `
  mutation StartCustomerAnonymization($customerId: ID!) {
    order {
      startCustomerAnonymization(customerId: $customerId) {
        ${CUSTOMER_ANONYMIZATION_JOB_FIELDS}
      }
    }
  }
`;

export const CANCEL_CUSTOMER_ANONYMIZATION_MUTATION = `
  mutation CancelCustomerAnonymization($id: ID!) {
    order {
      cancelCustomerAnonymization(id: $id) {
        ${CUSTOMER_ANONYMIZATION_JOB_FIELDS}
      }
    }
  }
`;

export const RESUME_CUSTOMER_ANONYMIZATION_MUTATION = `
  mutation ResumeCustomerAnonymization($id: ID!) {
    order {
      resumeCustomerAnonymization(id: $id) {
        ${CUSTOMER_ANONYMIZATION_JOB_FIELDS}
      }
    }
  }
`;

export const CUSTOMER_ANONYMIZATION_JOB_QUERY = `
  query CustomerAnonymizationJob($id: ID!) {
    order {
      customerAnonymizationJob(id: $id) {
        ${CUSTOMER_ANONYMIZATION_JOB_FIELDS}
      }
    }
  }
`;

export const ACTIVE_CUSTOMER_ANONYMIZATION_JOB_QUERY = `
  query ActiveCustomerAnonymizationJob($customerId: ID!) {
    order {
      activeCustomerAnonymizationJob(customerId: $customerId) {
        ${CUSTOMER_ANONYMIZATION_JOB_FIELDS}
      }
    }
  }
`;

export const LATEST_CUSTOMER_ANONYMIZATION_JOB_QUERY = `
  query LatestCustomerAnonymizationJob($customerId: ID!) {
    order {
      latestCustomerAnonymizationJob(customerId: $customerId) {
        ${CUSTOMER_ANONYMIZATION_JOB_FIELDS}
      }
    }
  }
`;
