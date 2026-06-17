import axios from "axios";
import { useKeycloak } from "@/providers/KeycloakProvider";
import { useEffect } from "react";

// Buat instance axios terpisah agar tidak menimpa axios global
const axiosInstance = axios.create();

export const useAxiosAuth = () => {
  const { keycloak } = useKeycloak();

  useEffect(() => {
    // Mendaftarkan interceptor pada request
    const requestIntercept = axiosInstance.interceptors.request.use(
      async (config) => {
        if (keycloak && keycloak.authenticated) {
          try {
            // Cek & perbarui token sebelum request berjalan (min: 30 detik)
            await keycloak.updateToken(30);
            
            // Sisipkan token terbaru ke headers
            if (!config.headers["Authorization"]) {
              config.headers["Authorization"] = `Bearer ${keycloak.token}`;
            }
          } catch (error) {
            console.error("Gagal memperbarui token", error);
            keycloak.login(); // Paksa login jika refresh_token juga expired/gagal
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Opsional: interceptor untuk respons (handle error 401 dari backend)
    const responseIntercept = axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        // Jika API membalas Unauthorized (401), paksa login ulang
        if (error.response?.status === 401 && keycloak) {
          keycloak.login();
        }
        return Promise.reject(error);
      }
    );

    // Cleanup fungsi ketika komponen di-unmount
    return () => {
      axiosInstance.interceptors.request.eject(requestIntercept);
      axiosInstance.interceptors.response.eject(responseIntercept);
    };
  }, [keycloak]);

  // Kembalikan axios instance yang sudah dimodifikasi
  return axiosInstance;
};
