# Ergo Wallet Svelte Component

Una librería de componentes Svelte para integrar fácilmente wallets de Ergo en tus aplicaciones.

## 🚀 Características

- ✅ **Componente Wallet listo para usar** - Botón de conexión con dropdown de información
- ✅ **Soporte para múltiples wallets** - Nautilus y SAFEW
- ✅ **Detección automática** - Detecta qué wallets están instaladas
- ✅ **Gestión de estado reactiva** - Usando Svelte stores
- ✅ **TypeScript** - Completamente tipado
- ✅ **UI Components incluidos** - No necesitas shadcn-svelte

## 📦 Instalación

### Desde GitHub

```bash
npm install github:tu-usuario/wallet-svelte-component
```

El script `prepare` se ejecutará automáticamente después de la instalación, generando el directorio `dist/` con los archivos compilados.

## 🎯 Uso Básico

```svelte
<script>
  import { WalletButton } from 'wallet-svelte-component';
</script>

<WalletButton />
```

## 📚 API

### WalletButton

Componente principal que muestra un botón para conectar/desconectar la wallet.

**Props:**
- `explorerUrl` (opcional): URL del explorador de bloques. Por defecto: `"https://explorer.ergoplatform.com/en/addresses/"`

```svelte
<WalletButton explorerUrl="https://explorer.ergoplatform.com/en/addresses/" />
```

### Stores

Puedes acceder al estado de la wallet usando los stores exportados:

```svelte
<script>
  import { 
    walletConnected,
    walletAddress,
    walletBalance,
    walletManager 
  } from 'wallet-svelte-component';
</script>

{#if $walletConnected}
  <p>Dirección: {$walletAddress}</p>
  <p>Balance: {Number($walletBalance.nanoErgs) / 1e9} ERG</p>
{/if}
```

### WalletManager

Gestiona la conexión y estado de las wallets.

**Métodos:**
- `connectWallet(walletId: string)`: Conecta una wallet específica
- `disconnectWallet()`: Desconecta la wallet actual
- `refreshBalance()`: Actualiza el balance
- `openModal()`: Abre el modal de selección de wallet
- `closeModal()`: Cierra el modal

```svelte
<script>
  import { walletManager } from 'wallet-svelte-component';
  
  async function connect() {
    await walletManager.connectWallet('nautilus');
  }
</script>
```

### WalletAddressChangeHandler

Componente que detecta cambios de dirección y solicita al usuario refrescar la página.

```svelte
<script>
  import { WalletAddressChangeHandler } from 'wallet-svelte-component';
</script>

<WalletAddressChangeHandler />
```

## 🎨 Estilos

La librería usa Tailwind CSS para los estilos. Asegúrate de tener Tailwind configurado en tu proyecto.

Variables CSS que puedes personalizar:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  --border: 214.3 31.8% 91.4%;
  --accent: 210 40% 96.1%;
  --accent-foreground: 222.2 47.4% 11.2%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
}
```

## 🔧 Desarrollo

```bash
# Instalar dependencias
npm install

# Empaquetar la librería
npm run package

# Verificar tipos
npm run check
```

## 📝 Ejemplo Completo

```svelte
<script>
  import { 
    WalletButton, 
    WalletAddressChangeHandler,
    walletConnected,
    walletAddress,
    walletBalance 
  } from 'wallet-svelte-component';
</script>

<header>
  <h1>Mi App Ergo</h1>
  <WalletButton />
</header>

{#if $walletConnected}
  <main>
    <h2>Bienvenido!</h2>
    <p>Dirección: {$walletAddress}</p>
    <p>Balance: {Number($walletBalance.nanoErgs) / 1e9} ERG</p>
    
    {#if $walletBalance.tokens.length > 0}
      <h3>Tokens:</h3>
      <ul>
        {#each $walletBalance.tokens as token}
          <li>{token.tokenId}: {Number(token.amount)}</li>
        {/each}
      </ul>
    {/if}
  </main>
{:else}
  <main>
    <p>Por favor, conecta tu wallet para continuar</p>
  </main>
{/if}

<WalletAddressChangeHandler />
```

## 🔧 Desarrollo

```bash
# Instalar dependencias
npm install

# Empaquetar la librería
npm run package

# Verificar tipos
npm run check
```

## 🐛 Troubleshooting

### Error: "Cannot find module"

Si ves errores como `Cannot find module 'wallet-svelte-component'`, asegúrate de que:

1. El script `prepare` se haya ejecutado correctamente durante la instalación
2. El directorio `dist/` existe en `node_modules/wallet-svelte-component/`
3. Ejecuta manualmente: `cd node_modules/wallet-svelte-component && npm run package`

### Estilos no se aplican

La librería usa Tailwind CSS. Asegúrate de:

1. Tener Tailwind CSS instalado en tu proyecto
2. Configurar las variables CSS personalizadas en tu archivo de estilos global
3. Incluir los componentes de la librería en tu configuración de Tailwind:

```js
// tailwind.config.js
module.exports = {
  content: [
    './src/**/*.{html,js,svelte,ts}',
    './node_modules/wallet-svelte-component/**/*.svelte'
  ],
  // ...
}
```

## 🤝 Contribuir

Las contribuciones son bienvenidas! Por favor, abre un issue o pull request.

## 📄 Licencia

MIT

## 🔗 Enlaces

- [Ergo Platform](https://ergoplatform.org/)
- [Nautilus Wallet](https://github.com/capt-nemo429/nautilus-wallet)
- [SAFEW Wallet](https://github.com/ThierryM1212/SAFEW)
