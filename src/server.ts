import { createWebhookReplayTool } from "./webhook-replay.js";
import { createPrepareMediaUploadTool, createCompleteMediaUploadTool } from "./direct-media-upload.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CmssyApi } from "./graphql-client.js";
import { PACKAGE_VERSION } from "./package-version.js";
import {
  listPagesTool,
  getPageTool,
  getSiteConfigTool,
  listBlockTypesTool,
  listBlockUsageTool,
  getWorkspaceInfoTool,
  listMediaTool,
  uploadMediaTool,
  listMediaFoldersTool,
  createMediaFolderTool,
  updateMediaFolderTool,
  deleteMediaFolderTool,
  deleteMediaTool,
  listTrashedMediaTool,
  restoreMediaTool,
  moveMediaTool,
  createPageTool,
  updatePageBlocksTool,
  promoteDevDraftTool,
  updatePageSettingsTool,
  listPageTypesTool,
  createPageTypeTool,
  getPageTypeTool,
  updatePageTypeTool,
  deletePageTypeTool,
  publishPageTool,
  unpublishPageTool,
  takeOverPageLockTool,
  revertToPublishedTool,
  deletePageTool,
  listTrashedPagesTool,
  restorePageTool,
  updatePageLayoutTool,
  addBlockToPageTool,
  updateBlockContentTool,
  patchBlockContentTool,
  removeBlockFromPageTool,
  listFormsTool,
  getFormTool,
  createFormTool,
  updateFormTool,
  deleteFormTool,
  listFormSubmissionsTool,
  getFormSubmissionTool,
  updateFormSubmissionStatusTool,
  deleteFormSubmissionTool,
  listModelsTool,
  getModelTool,
  createModelTool,
  updateModelTool,
  deleteModelTool,
  listRecordsTool,
  getRecordTool,
  saveRecordDraftTool,
  publishRecordDraftTool,
  discardRecordDraftTool,
  createRecordTool,
  updateRecordTool,
  deleteRecordTool,
  importRecordsTool,
  startRecordImportTool,
  getRecordImportTool,
  listRecordImportRowsTool,
  confirmRecordImportTool,
  cancelRecordImportTool,
  resumeRecordImportTool,
  bulkUpdateRecordsTool,
  listOrdersTool,
  salesReportTool,
  getOrderTool,
  getOrderPipelineTool,
  createManualOrderTool,
  editOrderTool,
  updateOrderDetailsTool,
  markOrderPaidTool,
  recordOrderPaymentTool,
  refundOrderTool,
  cancelOrderTool,
  closeOrderTool,
  createReturnTool,
  approveReturnTool,
  rejectReturnTool,
  cancelReturnTool,
  receiveReturnTool,
  refundReturnTool,
  completeReturnTool,
  updateReturnTrackingTool,
  reopenOrderTool,
  createShipmentTool,
  updateShipmentTool,
  setOrderPipelineStageTool,
  recordOrderInvoiceTool,
  recordOrderInvoiceCorrectionTool,
  anonymizeOrderTool,
  deleteJunkOrderTool,
  startCustomerAnonymizationTool,
  getCustomerAnonymizationJobTool,
  cancelCustomerAnonymizationTool,
  resumeCustomerAnonymizationTool,
  listCartsTool,
  deleteCartsTool,
  listDiscountsTool,
  getDiscountTool,
  createDiscountTool,
  updateDiscountTool,
  setDiscountEnabledTool,
  listProductsTool,
  bulkUpdateProductsTool,
  bulkDeleteProductsTool,
  startBulkDeleteProductsTool,
  startBulkUpdateProductsTool,
  getProductBulkJobTool,
  cancelProductBulkJobTool,
  resumeProductBulkJobTool,
  setProductTiersTool,
  setProductVariantsTool,
  setProductCurrencyPricesTool,
  updateCartConfigTool,
  clearCartConfigTool,
  listWebhooksTool,
  listEmailConfigurationsTool,
  listWebhookDeliveriesTool,
  listWebhookEventTypesTool,
  createWebhookTool,
  updateWebhookTool,
  rotateWebhookSecretTool,
  deleteWebhookTool,
  listTeamTool,
  listRolesTool,
  listCustomersTool,
  getCustomerTool,
  suspendCustomerTool,
  unsuspendCustomerTool,
  sendCustomerPasswordResetTool,
  resendCustomerVerificationTool,
  unlockCustomerTool,
  setCustomerCompanyRoleTool,
  listPriceListsTool,
  getPriceListTool,
  createPriceListTool,
  updatePriceListTool,
  deletePriceListTool,
  setPriceListEntryTool,
  setPriceListEntriesTool,
  removePriceListEntriesTool,
  setCustomerPriceListTool,
  setCompanyPriceListTool,
  setCompanyPriceDisplayModeTool,
  setCompanyTaxRoundingTool,
  setCompanyVatIdTool,
  setCompanyVatVerifiedTool,
  setCompanyTaxExemptionTool,
  listSalesChannelsTool,
  getSalesChannelTool,
  createSalesChannelTool,
  updateSalesChannelTool,
  deleteSalesChannelTool,
  type AiTool,
} from "@cmssy/ai-tools";
import { createMcpWorkspaceOps } from "./ai-tools-ops.js";
import { bindSharedTool } from "./ai-tools-binder.js";
import { createUpdateRegionSettingsTool } from "./region-settings.js";
import {
  createGetSiteSetupTool,
  createSetPreviewUrlTool,
  SITE_SETUP_INSTRUCTIONS,
} from "./site-setup.js";
import {
  PAGES_QUERY,
  SITE_CONFIG_QUERY,
  CURRENT_WORKSPACE_QUERY,
} from "./queries.js";
import type { PageListEntry, SiteConfig, Workspace } from "./types.js";

export function toolCatalogue(client: CmssyApi, uploadTool: AiTool): AiTool[] {
  return [
    // ─── Read Tools ──────────────────────────────────────────────

    createGetSiteSetupTool(client),
    listPagesTool,
    getPageTool,
    getSiteConfigTool,
    createSetPreviewUrlTool(client),
    listBlockTypesTool,
    listBlockUsageTool,
    getWorkspaceInfoTool,
    listMediaTool,
    uploadTool,
    createPrepareMediaUploadTool(client),
    createCompleteMediaUploadTool(client),
    listMediaFoldersTool,
    createMediaFolderTool,
    updateMediaFolderTool,
    deleteMediaFolderTool,
    deleteMediaTool,
    listTrashedMediaTool,
    restoreMediaTool,
    moveMediaTool,
    listTeamTool,
    listRolesTool,
    listCustomersTool,
    getCustomerTool,
    suspendCustomerTool,
    unsuspendCustomerTool,
    sendCustomerPasswordResetTool,
    resendCustomerVerificationTool,
    unlockCustomerTool,
    setCustomerCompanyRoleTool,
    listPriceListsTool,
    getPriceListTool,
    createPriceListTool,
    updatePriceListTool,
    deletePriceListTool,
    setPriceListEntryTool,
    setPriceListEntriesTool,
    removePriceListEntriesTool,
    setCustomerPriceListTool,
    setCompanyPriceListTool,
    setCompanyPriceDisplayModeTool,
    setCompanyTaxRoundingTool,
    setCompanyVatIdTool,
    setCompanyVatVerifiedTool,
    setCompanyTaxExemptionTool,
    listSalesChannelsTool,
    getSalesChannelTool,
    createSalesChannelTool,
    updateSalesChannelTool,
    deleteSalesChannelTool,

    // ─── Write Tools ─────────────────────────────────────────────

    createPageTool,
    updatePageBlocksTool,
    promoteDevDraftTool,
    updatePageSettingsTool,
    listPageTypesTool,
    createPageTypeTool,
    getPageTypeTool,
    updatePageTypeTool,
    deletePageTypeTool,
    publishPageTool,
    unpublishPageTool,
    takeOverPageLockTool,
    revertToPublishedTool,
    deletePageTool,
    listTrashedPagesTool,
    restorePageTool,

    // ─── Layout Tools ──────────────────────────────────────────

    updatePageLayoutTool,
    createUpdateRegionSettingsTool(client),

    // ─── Block Helper Tools (read-modify-write) ─────────────────

    addBlockToPageTool,
    updateBlockContentTool,
    patchBlockContentTool,
    removeBlockFromPageTool,

    // ─── Form Tools ──────────────────────────────────────────────

    listFormsTool,
    getFormTool,
    createFormTool,
    updateFormTool,
    deleteFormTool,
    listFormSubmissionsTool,
    getFormSubmissionTool,
    updateFormSubmissionStatusTool,
    deleteFormSubmissionTool,

    // ─── Model Tools (Custom Data Models) ────────────────────────

    listModelsTool,
    getModelTool,
    createModelTool,
    updateModelTool,
    deleteModelTool,
    listRecordsTool,
    getRecordTool,
    saveRecordDraftTool,
    publishRecordDraftTool,
    discardRecordDraftTool,
    createRecordTool,
    updateRecordTool,
    deleteRecordTool,
    importRecordsTool,
    startRecordImportTool,
    getRecordImportTool,
    listRecordImportRowsTool,
    confirmRecordImportTool,
    cancelRecordImportTool,
    resumeRecordImportTool,
    bulkUpdateRecordsTool,

    // ─── Commerce: Orders ────────────────────────────────────────

    listOrdersTool,
    salesReportTool,
    getOrderTool,
    getOrderPipelineTool,
    createManualOrderTool,
    editOrderTool,
    updateOrderDetailsTool,
    markOrderPaidTool,
    recordOrderPaymentTool,
    refundOrderTool,
    cancelOrderTool,
    closeOrderTool,
    reopenOrderTool,
    createShipmentTool,
    updateShipmentTool,
    createReturnTool,
    approveReturnTool,
    rejectReturnTool,
    cancelReturnTool,
    receiveReturnTool,
    refundReturnTool,
    completeReturnTool,
    updateReturnTrackingTool,
    setOrderPipelineStageTool,
    recordOrderInvoiceTool,
    recordOrderInvoiceCorrectionTool,
    anonymizeOrderTool,
    deleteJunkOrderTool,
    startCustomerAnonymizationTool,
    getCustomerAnonymizationJobTool,
    cancelCustomerAnonymizationTool,
    resumeCustomerAnonymizationTool,

    // ─── Commerce: Carts ─────────────────────────────────────────

    listCartsTool,
    deleteCartsTool,

    // ─── Commerce: Discounts ─────────────────────────────────────

    listDiscountsTool,
    getDiscountTool,
    createDiscountTool,
    updateDiscountTool,
    setDiscountEnabledTool,

    // ─── Commerce: Products (catalog over model records) ─────────

    listProductsTool,
    bulkUpdateProductsTool,
    bulkDeleteProductsTool,
    startBulkDeleteProductsTool,
    startBulkUpdateProductsTool,
    getProductBulkJobTool,
    cancelProductBulkJobTool,
    resumeProductBulkJobTool,
    setProductTiersTool,
    setProductVariantsTool,
    setProductCurrencyPricesTool,
    updateCartConfigTool,
    clearCartConfigTool,

    // ─── Webhooks ────────────────────────────────────────────────

    listWebhooksTool,
    listWebhookDeliveriesTool,
    listWebhookEventTypesTool,
    createWebhookTool,
    updateWebhookTool,
    rotateWebhookSecretTool,
    createWebhookReplayTool(client),
    deleteWebhookTool,

    // ─── Email ───────────────────────────────────────────────────

    listEmailConfigurationsTool,
  ];
}

export function createServer(client: CmssyApi) {
  const server = new McpServer(
    { name: "cmssy", version: PACKAGE_VERSION },
    { instructions: SITE_SETUP_INSTRUCTIONS },
  );

  const sharedOps = createMcpWorkspaceOps(client);
  for (const tool of toolCatalogue(client, {
    ...uploadMediaTool,
    description: "Stream a local filePath into Media up to the organization limit. URL and base64 sources are limited to 50 MiB and request limits. Only recognized raster images, audio and video default to public. Documents and unrecognized signatures stay private. Local SVG files stay private. Review visibility in Media before linking.",
  })) {
    bindSharedTool(server, tool, sharedOps);
  }

  // ─── Resources ───────────────────────────────────────────────

  server.resource(
    "sitemap",
    "cmssy://sitemap",
    {
      description: "Full page tree as JSON — all pages with hierarchy",
      mimeType: "application/json",
    },
    async (uri) => {
      const data = await client.query<{ page: { list: PageListEntry[] } }>(
        PAGES_QUERY,
      );
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(data.page.list, null, 2),
          },
        ],
      };
    },
  );

  server.resource(
    "workspace",
    "cmssy://workspace",
    {
      description: "Workspace info and site configuration merged",
      mimeType: "application/json",
    },
    async (uri) => {
      const [workspaceData, configData] = await Promise.all([
        client.query<{ workspace: { current: Workspace | null } }>(
          CURRENT_WORKSPACE_QUERY,
        ),
        client.query<{ siteConfig: { get: SiteConfig | null } }>(
          SITE_CONFIG_QUERY,
        ),
      ]);
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify(
              {
                workspace: workspaceData.workspace.current,
                siteConfig: configData.siteConfig.get,
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  return server;
}
