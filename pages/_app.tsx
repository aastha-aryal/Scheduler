import type { AppProps } from "next/app";
import Head from "next/head";
// @ts-ignore: Next.js provides type support for global stylesheet imports.
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Scheduler.ai</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Class routines for students, teachers and department heads." />
      </Head>
      <Component {...pageProps} />
    </>
  );
}
