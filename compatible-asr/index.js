/**
 * @local/compatible-asr — DSH host entry.
 *
 * The provider implementation lives in ./core.js (pure Node, offline-testable);
 * this entry adds the schemastery Config schema the DSH plugin loader exposes
 * to the settings page and re-exports the plugin surface.
 */
import z from '@deepseek-ai/schemastery'

export {
  name,
  inject,
  PROVIDER_ID,
  ENDPOINT_SUFFIX,
  CREDENTIAL_PREFIX,
  CREDENTIAL_SUFFIX,
  REQUEST_TIMEOUT_MS,
  MAX_RESPONSE_BYTES,
  deriveCredentialRef,
  normalizeEndpoint,
  readProviderConfig,
  apply,
} from './core.js'

/** Editable (volatile) deployment settings; all default to "not configured". */
export const Config = z.object({
  endpoint: z.string().default('').volatile(),
  model: z.string().default('').volatile(),
  credentialRef: z.string().default('').volatile(),
})
