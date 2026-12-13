import Head from 'next/head';
import '../styles/app.css';
export default function App({ Component, pageProps }) {
  return (<>
    <Head><title>ALYAZZ CHAT</title>
      <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" /></Head>
    <Component {...pageProps} />
  </>);
}
