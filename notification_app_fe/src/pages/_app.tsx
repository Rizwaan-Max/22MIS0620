import React from "react";
import type { AppProps } from "next/app";
import Head from "next/head";
import Navbar from "../components/Navbar";
import "../styles/globals.css";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>Campus Notification Platform</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="Campus notifications for placements, events and results" />
      </Head>

      <Navbar />

      <main style={{ minHeight: "calc(100vh - 58px)", backgroundColor: "#f5f6fa" }}>
        <Component {...pageProps} />
      </main>
    </>
  );
}
