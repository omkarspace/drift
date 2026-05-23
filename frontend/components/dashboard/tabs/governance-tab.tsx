"use client"

import { Shield, Users, FileText, Globe, Key, Activity, Clock, CheckCircle, XCircle } from "lucide-react"
import { useState, useEffect } from "react"

interface GovernanceTabProps {
  selectedModel: string
}

export function GovernanceTab({ selectedModel }: GovernanceTabProps) {
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchAuditLogs() {
      setLoading(true)
      try {
        const response = await fetch('/audit/logs?limit=20', {
          headers: { 'X-User-Role': 'admin' }
        })
        if (response.ok) {
          const data = await response.json()
          setAuditLogs(Array.isArray(data) ? data : [])
        }
      } catch (e) {
        console.error('Failed to fetch audit logs', e)
        setAuditLogs([])
      } finally {
        setLoading(false)
      }
    }
    fetchAuditLogs()
  }, [selectedModel])

  const roles = [
    { name: 'admin', permissions: 'Full access', users: 2, status: 'active' },
    { name: 'data_scientist', permissions: 'Read, Write', users: 5, status: 'active' },
    { name: 'ml_engineer', permissions: 'Read, Write, Deploy', users: 3, status: 'active' },
    { name: 'ops', permissions: 'Read, Monitor', users: 2, status: 'active' },
    { name: 'viewer', permissions: 'Read only', users: 10, status: 'active' },
  ]

  const dataResidency = [
    { region: 'US East', compliance: 'SOC2, HIPAA', status: 'active' },
    { region: 'EU Central', compliance: 'GDPR', status: 'active' },
    { region: 'AP South', compliance: 'PDPA', status: 'pending' },
  ]

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* RBAC Section */}
      <div className="rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Shield className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">Role-Based Access Control</h3>
            <p className="text-sm text-muted-foreground">Manage user roles and permissions</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((role) => (
            <div key={role.name} className="rounded-lg border border-border/20 p-4 hover:bg-muted/30 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium capitalize">{role.name}</span>
                <span className="flex items-center gap-1 text-xs text-foreground">
                  <CheckCircle className="h-3 w-3" /> {role.status}
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-2">{role.permissions}</p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="h-3 w-3" /> {role.users} users
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs Section */}
      <div className="rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">Audit Logs</h3>
            <p className="text-sm text-muted-foreground">Recent system activities and user actions</p>
          </div>
        </div>
        
        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading audit logs...</div>
        ) : auditLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No audit logs available</div>
        ) : (
          <div className="space-y-2">
            {auditLogs.slice(0, 10).map((log: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
                <div className="flex items-center gap-3">
                  <Activity className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{log.action || 'Unknown action'}</p>
                    <p className="text-xs text-muted-foreground">{log.resource || 'N/A'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">{log.user_role || 'system'}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Data Residency Section */}
      <div className="rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Globe className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">Data Residency & Compliance</h3>
            <p className="text-sm text-muted-foreground">Regional data storage and compliance status</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dataResidency.map((region) => (
            <div key={region.region} className="rounded-lg border border-border/20 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{region.region}</span>
                {region.status === 'active' ? (
                  <span className="flex items-center gap-1 text-xs text-foreground">
                    <CheckCircle className="h-3 w-3" /> Active
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" /> Pending
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{region.compliance}</p>
            </div>
          ))}
        </div>
      </div>

      {/* API Keys Section */}
      <div className="rounded-xl border border-border/30 bg-card/40 backdrop-blur-sm p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Key className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">API Keys & Access</h3>
            <p className="text-sm text-muted-foreground">Manage API access tokens</p>
          </div>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
            <div className="flex items-center gap-3">
              <Key className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Production API Key</p>
                <p className="text-xs text-muted-foreground">pk_live_••••••••••••</p>
              </div>
            </div>
            <span className="text-xs text-foreground">Active</span>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
            <div className="flex items-center gap-3">
              <Key className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Development API Key</p>
                <p className="text-xs text-muted-foreground">pk_test_••••••••••••</p>
              </div>
            </div>
            <span className="text-xs text-foreground">Active</span>
          </div>
        </div>
      </div>
    </div>
  )
}
