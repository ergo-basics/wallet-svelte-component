// Global window type augmentation for ErgoPay and other wallet connectors
declare global {
    interface Window {
        ergo?: {
            get_used_addresses(): Promise<string[]>;
            get_change_address(): Promise<string>;
            sign_tx(unsignedTx: any): Promise<any>;
            submit_tx(signedTx: any): Promise<string>;
            get_current_height(): Promise<number>;
            get_utxos(filter?: any): Promise<any[]>;
        };
        ergoConnector?: {
            nautilus?: {
                connect(): Promise<boolean>;
                disconnect(): Promise<void>;
                isConnected(): Promise<boolean>;
            };
            safew?: {
                connect(): Promise<boolean>;
                disconnect(): Promise<void>;
                isConnected(): Promise<boolean>;
            };
        };
        ergopay?: {
            connect(): Promise<{ address: string; sessionId?: string }>;
            disconnect(): Promise<void>;
            isConnected(): Promise<boolean>;
            get_used_addresses?(): Promise<string[]>;
            get_change_address?(): Promise<string>;
            sign_tx?(unsignedTx: any): Promise<any>;
            submit_tx?(signedTx: any): Promise<string>;
            get_current_height?(): Promise<number>;
        };
    }
}

export {};
