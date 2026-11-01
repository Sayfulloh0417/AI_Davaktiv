import React from "react";
import ReactDOM from "react-dom/client";
import "./theme.css";
import "./index.css";
import App from "./App";
import { I18nProvider } from "./i18n";

document.documentElement.dataset.theme = localStorage.getItem("theme") || "light";
ReactDOM.createRoot(document.getElementById("root")).render(<I18nProvider><App /></I18nProvider>);
