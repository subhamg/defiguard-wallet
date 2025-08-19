# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

### Quick Task (30 minutes):

➡ Build a basic wallet interface with Web3.js in the provided codebase.\
➡ It should enable sending and receiving ETH.

**Note: This task is designed to give us insight into your approach: how you think through challenges, decide what’s important, and work efficiently under time constraints. It’s not about crafting a perfect solution. Just do as much as you can in 30 minutes.**

## Wallet

This project includes a minimal ETH wallet page built with Web3.js.

- Route: `/wallet`
- Files:
  - `src/hooks/useWeb3Wallet.js`
  - `src/components/WalletCard.jsx`
  - `src/components/SendEthForm.jsx`
  - `src/pages/Wallet.jsx`

### Testing steps

1. Start the app and open `/wallet`.
2. Click "Connect" (MetaMask will prompt). If MetaMask is not installed, you will see a notice.
3. Verify your address and balance appear.
4. Send test ETH to your wallet from another wallet; after the next block, the balance updates and an "Incoming ETH detected" notice appears.
5. To send ETH: enter a recipient and amount, click Send, and observe pending/success feedback. Verify on a block explorer if desired.
6. Click Disconnect to clear the connected session in the app (MetaMask permissions remain; revoke from the wallet UI if needed).

Notes:

- MetaMask is required. If not installed, the page shows an install notice and connect/send are disabled.
- Balance updates on new blocks via `eth.subscribe('newBlockHeaders')` when supported, or polling every 10s otherwise.
