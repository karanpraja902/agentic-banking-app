import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Code2, DollarSign, RefreshCw, Wrench } from 'lucide-react';
import { AnalyticsAPI } from '../services/analyticsApi';
import type { ToolDefinition } from '../types/analytics';

const ToolAnalytics: React.FC = () => {
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeTools = useMemo(() => tools.filter((tool) => tool.is_active), [tools]);
  const totalEstimatedCost = useMemo(
    () => tools.reduce((sum, tool) => sum + tool.cost_per_call_cents, 0),
    [tools]
  );

  useEffect(() => {
    loadTools();
  }, []);

  const loadTools = async () => {
    try {
      setLoading(true);
      setError(null);
      const toolDefinitions = await AnalyticsAPI.getToolDefinitions();
      setTools(toolDefinitions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tool definitions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading tool analytics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Tool Analytics</h2>
          <p className="text-sm text-gray-500">Registered tools available to the banking agent.</p>
        </div>
        <button
          onClick={loadTools}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Tools</p>
              <p className="text-2xl font-bold text-gray-900">{tools.length}</p>
            </div>
            <Wrench className="h-7 w-7 text-blue-600" />
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Tools</p>
              <p className="text-2xl font-bold text-gray-900">{activeTools.length}</p>
            </div>
            <Code2 className="h-7 w-7 text-green-600" />
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Cost Per Full Pass</p>
              <p className="text-2xl font-bold text-gray-900">{totalEstimatedCost.toFixed(2)}¢</p>
            </div>
            <DollarSign className="h-7 w-7 text-purple-600" />
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {tools.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            <Wrench className="mx-auto mb-4 h-12 w-12 opacity-50" />
            <p>No tool definitions found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {tools.map((tool) => (
              <div key={tool.id} className="p-5">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-gray-900">{tool.name}</h3>
                      <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                        v{tool.version}
                      </span>
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                        tool.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {tool.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    {tool.description && (
                      <p className="mt-1 text-sm text-gray-600">{tool.description}</p>
                    )}
                  </div>
                  <div className="text-sm font-medium text-gray-700">
                    {tool.cost_per_call_cents.toFixed(2)}¢ / call
                  </div>
                </div>
                <pre className="mt-4 overflow-x-auto rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
                  {JSON.stringify(tool.input_schema, null, 2)}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ToolAnalytics;
