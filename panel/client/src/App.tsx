import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import Dashboard from "@/pages/dashboard";
import SessionDetail from "@/pages/session/[id]";
import NotFound from "@/pages/not-found";
import Analytics from "@/pages/analytics";
import Config from "@/pages/config";
import Login from "@/pages/login";
import Terminal from "@/pages/terminal";
import Settings from "@/pages/settings";
import React from "react";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  // FIX: Previously checked both authToken AND authenticated flag (redundant dual-check).
  //      Now only checks authToken — the authenticated flag was a legacy remnant.
  //      If only the legacy flag exists (no token), the user would pass the guard
  //      but all API calls would 401. Now they're correctly sent to login.
  const isAuthenticated = !!localStorage.getItem("authToken");

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/session/:id">
        <ProtectedRoute component={SessionDetail} />
      </Route>
      <Route path="/analytics">
        <ProtectedRoute component={Analytics} />
      </Route>
      <Route path="/config">
        <ProtectedRoute component={Config} />
      </Route>
      <Route path="/terminal">
        <ProtectedRoute component={Terminal} />
      </Route>
      <Route path="/settings">
        <ProtectedRoute component={Settings} />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
