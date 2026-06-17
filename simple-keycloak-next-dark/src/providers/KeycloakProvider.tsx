"use client";

import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import Keycloak from "keycloak-js";

interface KeycloakContextType {
  keycloak: Keycloak | null;
  authenticated: boolean;
  login: () => void;
  logout: () => void;
}

const KeycloakContext = createContext<KeycloakContextType>({
  keycloak: null,
  authenticated: false,
  login: () => {},
  logout: () => {},
});

export const useKeycloak = () => useContext(KeycloakContext);

export const KeycloakProvider = ({ children }: { children: React.ReactNode }) => {
  const [keycloak, setKeycloak] = useState<Keycloak | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean>(false);
  const isRun = useRef(false);

  useEffect(() => {
    // Mencegah double call pada React Strict Mode
    if (isRun.current) return;
    isRun.current = true;

    // Membaca URL dari .env.local (default ke http://localhost:8080)
    const kc = new Keycloak({
      url: process.env.NEXT_PUBLIC_KEYCLOAK_URL || "http://localhost:8080",
      realm: process.env.NEXT_PUBLIC_KEYCLOAK_REALM || "myrealm",
      clientId: process.env.NEXT_PUBLIC_KEYCLOAK_CLIENT_ID || "nextjs-dark-client",
    });

    kc.init({
      onLoad: "login-required", // Paksa langsung pindah ke halaman login Keycloak jika belum login
      pkceMethod: "S256", 
      checkLoginIframe: true, // NYALAKAN iframe untuk mendeteksi Cross-App Logout
      checkLoginIframeInterval: 5, // Cek status login setiap 5 detik
    }).then((auth) => {
      setKeycloak(kc);
      setAuthenticated(auth);
    }).catch((error) => {
      console.error("Gagal terhubung ke Keycloak Server. Pastikan Docker Keycloak sudah berjalan di localhost:8080", error);
    });

    // EVENT LISTENER: Jika user logout dari aplikasi lain (App B), iframe akan mendeteksinya
    kc.onAuthLogout = () => {
      console.log("Sesi berakhir dari aplikasi lain! Melakukan redirect...");
      setAuthenticated(false);
      kc.login(); // Paksa kembali ke halaman login
    };

  }, []);

  const login = () => {
    if (keycloak) {
      keycloak.login();
    }
  };

  const logout = () => {
    if (keycloak) {
      keycloak.logout({ redirectUri: window.location.origin });
    }
  };

  // Jangan render anak-anaknya sampai instance keycloak siap
  if (!keycloak) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-gray-700">
        <h2 className="text-xl font-bold mb-2">Memuat Autentikasi...</h2>
        <p className="text-sm">Mencoba terhubung ke server backend lokal (Keycloak).</p>
      </div>
    );
  }

  return (
    <KeycloakContext.Provider value={{ keycloak, authenticated, login, logout }}>
      {children}
    </KeycloakContext.Provider>
  );
};
