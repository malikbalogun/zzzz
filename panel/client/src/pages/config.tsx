// FIX: This page used wrong API endpoints (/api/config/telegram instead of
//      /api/telegram/config) making it completely non-functional.
//      Redirecting to the dashboard Config tab which has the working implementation.
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Config() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    // The working Telegram config UI lives in the Dashboard "Config" tab.
    setLocation("/?tab=config");
  }, [setLocation]);

  return null;
}
