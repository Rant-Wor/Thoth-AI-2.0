"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Settings, ArrowRight } from "lucide-react";
import { FIXED_DATABASES, loadCustomDatabases, getAllDatabases } from "@/lib/databases";
import type { DatabaseConfig } from "@/lib/databases";
import SettingsModal from "@/components/SettingsModal";

export default function Home() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [allDatabases, setAllDatabases] = useState<DatabaseConfig[]>([]);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const customDatabases = loadCustomDatabases();
    setAllDatabases([...FIXED_DATABASES, ...customDatabases]);
    setMounted(true);
  }, []);

  const handleDatabaseClick = (slug: string) => {
    router.push(`/chat/${slug}`);
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50">
      {/* Header Bar */}
      <header className="border-b border-amber-200 bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-amber-900">☾✧ Thoth</h1>
            <p className="text-sm text-amber-700">by Integration Team</p>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 hover:bg-amber-100 rounded-lg transition-colors"
            aria-label="Settings"
          >
            <Settings className="w-6 h-6 text-amber-900" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <div className="mb-4">
            <span className="text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-800 to-orange-700">
              ☾✧ Thoth
            </span>
          </div>
          <p className="text-2xl text-amber-900 font-light mb-4">
            Intelligent Q&A System
          </p>
        </div>

        {/* Database Grid */}
        <div className="mb-16">
          {allDatabases.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-amber-700 text-lg">
                No databases available. Please add custom databases.
              </p>
            </div>
          ) : allDatabases.length === 1 ? (
            /* Featured Single Card */
            <div className="flex justify-center">
              <button
                onClick={() =>
                  handleDatabaseClick(allDatabases[0].slug)
                }
                className="w-full max-w-md"
              >
                <div
                  className="rounded-2xl p-8 text-white shadow-lg hover:shadow-xl transition-shadow cursor-pointer transform hover:scale-105"
                  style={{
                    background: allDatabases[0].bgGradient,
                  }}
                >
                  <div className="mb-6 text-5xl">
                    {allDatabases[0].icon}
                  </div>
                  <h2 className="text-3xl font-bold mb-2">
                    {allDatabases[0].name}
                  </h2>
                  {allDatabases[0].nameTh && (
                    <p className="text-lg opacity-90 mb-4">
                      {allDatabases[0].nameTh}
                    </p>
                  )}
                  <p className="text-base opacity-90 mb-6">
                    {allDatabases[0].description}
                  </p>
                  {allDatabases[0].descriptionTh && (
                    <p className="text-sm opacity-80 mb-6">
                      {allDatabases[0].descriptionTh}
                    </p>
                  )}
                  <div className="flex items-center gap-2 font-semibold">
                    Explore <ArrowRight className="w-5 h-5" />
                  </div>
                </div>
              </button>
            </div>
          ) : (
            /* Grid of Cards */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {allDatabases.map((db) => (
                <button
                  key={db.slug}
                  onClick={() => handleDatabaseClick(db.slug)}
                  className="text-left w-full"
                >
                  <div
                    className="rounded-xl p-6 text-white shadow-md hover:shadow-lg transition-shadow cursor-pointer transform hover:scale-102"
                    style={{
                      background: db.bgGradient,
                    }}
                  >
                    <div className="mb-4 text-4xl">{db.icon}</div>
                    <h3 className="text-xl font-bold mb-1">{db.name}</h3>
                    {db.nameTh && (
                      <p className="text-sm opacity-90 mb-3">
                        {db.nameTh}
                      </p>
                    )}
                    <p className="text-sm opacity-90 mb-4">
                      {db.description}
                    </p>
                    {db.descriptionTh && (
                      <p className="text-xs opacity-75">
                        {db.descriptionTh}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-amber-200 bg-white/50 backdrop-blur-sm py-6">
        <div className="max-w-7xl mx-auto px-6 text-center text-amber-800">
          <p className="font-light">
            Reaching Your Goals in The Digital Era
          </p>
        </div>
      </footer>

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
