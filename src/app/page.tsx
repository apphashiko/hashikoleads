"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeadGeneration } from "@/components/lead-generation";
import { Messaging } from "@/components/messaging";
import { MapPin, MessageSquare } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col flex-1">
      <header className="border-b px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">H</span>
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">HashikoLeads</h1>
            <p className="text-xs text-muted-foreground">
              Geração de leads e mensageria para pet shops
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-6">
        <Tabs defaultValue="leads" className="space-y-6">
          <TabsList>
            <TabsTrigger value="leads" className="gap-2">
              <MapPin className="h-4 w-4" />
              Geração de Leads
            </TabsTrigger>
            <TabsTrigger value="messaging" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Mensageria
            </TabsTrigger>
          </TabsList>

          <TabsContent value="leads">
            <LeadGeneration />
          </TabsContent>

          <TabsContent value="messaging">
            <Messaging />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
