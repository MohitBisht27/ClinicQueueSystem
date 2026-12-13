import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import App from "@/App";
import { Toaster } from "@/components/ui/sonner";
import { store } from "@/store";
import "@/index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
      <Toaster richColors position="top-center" />
    </Provider>
  </StrictMode>,
);
