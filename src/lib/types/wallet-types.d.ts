/**
 * Type declarations for Ergo wallet browser extensions
 * 
 * Ergo wallet extensions (Nautilus, SAFEW, etc.) inject properties into the
 * window object at runtime. These type declarations inform TypeScript about
 * these properties, enabling type checking and IDE autocomplete.
 * 
 * Reference: EIP-0012 - dApp Connector Specification
 * https://github.com/ergoplatform/eips/blob/master/eip-0012.md
 */

/**
 * Ergo wallet API interface
 * Provides methods for interacting with the user's wallet
 */
interface ErgoAPI {
  /**
   * Get all addresses that have been used by the wallet
   * @returns Promise resolving to array of Ergo addresses
   */
  get_used_addresses(): Promise<string[]>;

  /**
   * Get addresses that have not been used yet
   * @returns Promise resolving to array of unused Ergo addresses
   */
  get_unused_addresses(): Promise<string[]>;

  /**
   * Get the change address for the wallet
   * @returns Promise resolving to the change address
   */
  get_change_address(): Promise<string>;

  /**
   * Get wallet balance for a specific address or all addresses
   * @param address Optional specific address to check
   * @returns Promise resolving to balance as string (in nanoERG)
   */
  get_balance(address?: string): Promise<string>;

  /**
   * Sign an unsigned transaction
   * @param unsignedTx The unsigned transaction to sign
   * @returns Promise resolving to the signed transaction
   */
  sign_tx(unsignedTx: any): Promise<any>;

  /**
   * Sign a specific input of an unsigned transaction
   * @param unsignedTx The unsigned transaction
   * @param index Index of the input to sign
   * @returns Promise resolving to the signed input
   */
  sign_tx_input(unsignedTx: any, index: number): Promise<any>;

  /**
   * Submit a signed transaction to the network
   * @param signedTx The signed transaction to submit
   * @returns Promise resolving to the transaction ID
   */
  submit_tx(signedTx: any): Promise<string>;

  /**
   * Get UTXOs (Unspent Transaction Outputs) for the wallet
   * @param amount Optional minimum amount required
   * @param paginate Optional pagination parameters
   * @returns Promise resolving to array of UTXOs
   */
  get_utxos(amount?: string, paginate?: any): Promise<any[]>;

  /**
   * Get current blockchain height
   * @returns Promise resolving to the current block height
   */
  get_current_height(): Promise<number>;
}

/**
 * Base wallet connector interface
 * All wallet connectors implement these methods
 */
interface WalletConnector {
  /**
   * Connect to the wallet
   * @returns Promise resolving to true if connection successful
   */
  connect(): Promise<boolean>;

  /**
   * Disconnect from the wallet
   * @returns Promise resolving when disconnection is complete
   */
  disconnect(): Promise<void>;

  /**
   * Check if wallet is currently connected
   * @returns Promise resolving to connection status
   */
  isConnected(): Promise<boolean>;

  /**
   * Get wallet context information
   * @returns Promise resolving to wallet context
   */
  getContext(): Promise<any>;
}

/**
 * Nautilus wallet connector interface
 */
interface NautilusWallet extends WalletConnector {
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  isConnected(): Promise<boolean>;
  getContext(): Promise<any>;
}

/**
 * SAFEW (Simple And Fast Ergo Wallet) connector interface
 */
interface SAFEWWallet extends WalletConnector {
  connect(): Promise<boolean>;
  disconnect(): Promise<void>;
  isConnected(): Promise<boolean>;
  getContext(): Promise<any>;
}

/**
 * Ergo connector interface
 * Container for all available wallet connectors
 */
interface ErgoConnector {
  /**
   * Nautilus wallet connector
   * Available if Nautilus browser extension is installed
   */
  nautilus?: NautilusWallet;

  /**
   * SAFEW wallet connector
   * Available if SAFEW browser extension is installed
   */
  safew?: SAFEWWallet;

  // Additional wallets can be added here as they become available
}

/**
 * Augment the global Window interface
 * This tells TypeScript about wallet-related properties on the window object
 */
declare global {
  interface Window {
    /**
     * Ergo wallet connector object
     * Injected by Ergo wallet browser extensions
     * Contains references to available wallet connectors
     */
    ergoConnector?: ErgoConnector;

    /**
     * Active Ergo wallet API
     * Provides direct access to wallet methods after connection
     * Injected by the connected wallet extension
     */
    ergo?: ErgoAPI;
  }
}

// This export is required for TypeScript to treat this as a module
// and properly apply the global augmentation
export {};
