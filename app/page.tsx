'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { FiHome, FiMapPin, FiUsers, FiFileText, FiCreditCard, FiShield, FiBell, FiUser, FiPlus, FiSearch, FiCopy, FiCheck, FiUpload, FiDownload, FiChevronRight, FiChevronLeft, FiX, FiAlertTriangle, FiCheckCircle, FiClock, FiDollarSign, FiTrendingUp, FiMenu, FiPhone, FiMail, FiActivity, FiEye, FiLoader, FiCalendar, FiPaperclip, FiTrash2, FiEdit, FiStar, FiInfo, FiArrowRight, FiPercent, FiAlertCircle } from 'react-icons/fi'

// ─── CONSTANTS ──────────────────────────────────────────────────
const SCREENING_AGENT_ID = '699df2477b974901438b0f41'
const LEASE_AGENT_ID = '699df2472962f6d64b47e427'
const PAYMENT_AGENT_ID = '699df2471ca89ee4a276928e'

const THEME_VARS: React.CSSProperties = {
  '--background': '35 29% 95%',
  '--foreground': '30 22% 14%',
  '--card': '35 29% 92%',
  '--card-foreground': '30 22% 14%',
  '--primary': '27 61% 26%',
  '--primary-foreground': '35 29% 98%',
  '--secondary': '35 20% 88%',
  '--secondary-foreground': '30 22% 14%',
  '--accent': '43 75% 38%',
  '--accent-foreground': '35 29% 98%',
  '--muted': '35 15% 85%',
  '--muted-foreground': '30 20% 45%',
  '--border': '27 30% 75%',
  '--destructive': '0 84% 60%',
  '--ring': '27 61% 26%',
  '--radius': '0.5rem',
} as React.CSSProperties

const AGENTS = [
  { id: SCREENING_AGENT_ID, name: 'Tenant Screening Analyst', purpose: 'Risk assessment & fraud detection' },
  { id: LEASE_AGENT_ID, name: 'Lease Review Agent', purpose: 'Lease document analysis & clause extraction' },
  { id: PAYMENT_AGENT_ID, name: 'Payment Insights Agent', purpose: 'Payment analytics & collection health' },
]

// ─── TYPES ──────────────────────────────────────────────────────
interface Property {
  id: string
  name: string
  address: string
  units: number
  rentAmount: number
  propertyType: string
  description: string
  activeApplications: number
}

interface TenantApplication {
  id: string
  propertyId: string
  name: string
  email: string
  phone: string
  monthlyIncome: number
  employer: string
  applicationDate: string
  status: 'pending' | 'approved' | 'declined'
  screeningResults: ScreeningResult | null
  screeningPdfUrl: string | null
}

interface ScreeningResult {
  risk_score: number
  risk_level: string
  affordability_percentage: number
  affordability_status: string
  income_stability: string
  monthly_income: number
  rent_to_income_ratio: number
  fraud_flags: string[]
  compliance_flags: string[]
  recommendation: string
  recommendation_reasoning: string
  key_findings: string[]
  employment_verification: string
  rental_history_assessment: string
}

interface LeaseAnalysis {
  rent_amount: number
  currency: string
  lease_duration_months: number
  start_date: string
  end_date: string
  deposit_amount: number
  penalties: Array<{ type: string; description: string; amount: string }>
  key_clauses: Array<{ clause_name: string; summary: string; risk_level: string }>
  flagged_concerns: Array<{ concern: string; severity: string; suggestion: string }>
  missing_clauses: string[]
  plain_language_summary: string
  overall_assessment: string
}

interface PaymentRecord {
  id: string
  date: string
  tenantName: string
  property: string
  amount: number
  status: 'paid' | 'pending' | 'overdue' | 'partial'
}

interface PaymentInsights {
  total_collected: number
  total_outstanding: number
  collection_rate: number
  on_time_rate: number
  average_days_late: number
  total_tenants: number
  late_payers: Array<{ tenant_name: string; times_late: number; average_days_late: number; outstanding_amount: number }>
  monthly_summary: Array<{ month: string; collected: number; expected: number; collection_rate: number }>
  patterns: string[]
  recommendations: string[]
  health_score: number
  health_status: string
}

interface Signee {
  id: string
  email: string
  phone: string
  status: 'pending' | 'signed' | 'declined'
}

// ─── SAMPLE DATA ────────────────────────────────────────────────
const SAMPLE_PROPERTIES: Property[] = [
  { id: 'p1', name: 'Sandton Heights', address: '42 Rivonia Road, Sandton, Johannesburg, South Africa', units: 12, rentAmount: 15000, propertyType: 'Apartment Complex', description: 'Modern apartment complex in the heart of Sandton with secure parking and swimming pool.', activeApplications: 2 },
  { id: 'p2', name: 'Victoria Island Suites', address: '18 Adeola Odeku Street, Victoria Island, Lagos, Nigeria', units: 8, rentAmount: 450000, propertyType: 'Residential Block', description: 'Premium residential block offering ocean views and 24-hour security in Victoria Island.', activeApplications: 1 },
  { id: 'p3', name: 'Westlands Gardens', address: '7 Peponi Road, Westlands, Nairobi, Kenya', units: 6, rentAmount: 85000, propertyType: 'Townhouse Complex', description: 'Serene townhouse complex with landscaped gardens and communal amenities in Westlands.', activeApplications: 0 },
]

const SAMPLE_APPLICATIONS: TenantApplication[] = [
  { id: 'a1', propertyId: 'p1', name: 'Amara Okafor', email: 'amara.okafor@email.com', phone: '+234 801 234 5678', monthlyIncome: 55000, employer: 'Andela Nigeria', applicationDate: '2025-01-15', status: 'pending', screeningResults: null, screeningPdfUrl: null },
  { id: 'a2', propertyId: 'p1', name: 'Thabo Molefe', email: 'thabo.molefe@email.com', phone: '+27 82 345 6789', monthlyIncome: 42000, employer: 'Standard Bank SA', applicationDate: '2025-01-12', status: 'approved', screeningResults: null, screeningPdfUrl: null },
  { id: 'a3', propertyId: 'p2', name: 'Fatima Hassan', email: 'fatima.hassan@email.com', phone: '+254 712 345 678', monthlyIncome: 1200000, employer: 'Safaricom PLC', applicationDate: '2025-01-18', status: 'pending', screeningResults: null, screeningPdfUrl: null },
  { id: 'a4', propertyId: 'p2', name: 'Kwame Asante', email: 'kwame.asante@email.com', phone: '+233 24 567 8901', monthlyIncome: 980000, employer: 'MTN Ghana', applicationDate: '2025-01-10', status: 'declined', screeningResults: null, screeningPdfUrl: null },
  { id: 'a5', propertyId: 'p3', name: 'Naledi Dlamini', email: 'naledi.dlamini@email.com', phone: '+27 73 456 7890', monthlyIncome: 280000, employer: 'Discovery Health', applicationDate: '2025-01-20', status: 'pending', screeningResults: null, screeningPdfUrl: null },
]

const SAMPLE_PAYMENTS: PaymentRecord[] = [
  { id: 'pay1', date: '2025-02-01', tenantName: 'Thabo Molefe', property: 'Sandton Heights', amount: 15000, status: 'paid' },
  { id: 'pay2', date: '2025-02-01', tenantName: 'Fatima Hassan', property: 'Victoria Island Suites', amount: 450000, status: 'paid' },
  { id: 'pay3', date: '2025-02-01', tenantName: 'Naledi Dlamini', property: 'Westlands Gardens', amount: 85000, status: 'pending' },
  { id: 'pay4', date: '2025-01-01', tenantName: 'Thabo Molefe', property: 'Sandton Heights', amount: 15000, status: 'paid' },
  { id: 'pay5', date: '2025-01-01', tenantName: 'Fatima Hassan', property: 'Victoria Island Suites', amount: 450000, status: 'paid' },
  { id: 'pay6', date: '2025-01-01', tenantName: 'Naledi Dlamini', property: 'Westlands Gardens', amount: 85000, status: 'paid' },
  { id: 'pay7', date: '2024-12-01', tenantName: 'Thabo Molefe', property: 'Sandton Heights', amount: 15000, status: 'paid' },
  { id: 'pay8', date: '2024-12-01', tenantName: 'Fatima Hassan', property: 'Victoria Island Suites', amount: 420000, status: 'partial' },
  { id: 'pay9', date: '2024-12-01', tenantName: 'Naledi Dlamini', property: 'Westlands Gardens', amount: 85000, status: 'overdue' },
  { id: 'pay10', date: '2024-11-01', tenantName: 'Thabo Molefe', property: 'Sandton Heights', amount: 15000, status: 'paid' },
  { id: 'pay11', date: '2024-11-01', tenantName: 'Fatima Hassan', property: 'Victoria Island Suites', amount: 450000, status: 'paid' },
  { id: 'pay12', date: '2024-11-01', tenantName: 'Naledi Dlamini', property: 'Westlands Gardens', amount: 85000, status: 'paid' },
]

// ─── HELPER FUNCTIONS ───────────────────────────────────────────
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function formatCurrency(amount: number): string {
  if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M`
  if (amount >= 1000) return `${(amount / 1000).toFixed(0)}K`
  return amount.toLocaleString()
}

function getStatusColor(status: string): string {
  switch (status?.toLowerCase()) {
    case 'approved': case 'paid': case 'active': case 'low': case 'stable': case 'approve': case 'healthy': return 'bg-green-100 text-green-800 border-green-200'
    case 'pending': case 'caution': case 'moderate': case 'medium': return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'declined': case 'overdue': case 'high': case 'critical': case 'decline': case 'volatile': case 'unhealthy': return 'bg-red-100 text-red-800 border-red-200'
    case 'partial': return 'bg-orange-100 text-orange-800 border-orange-200'
    default: return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#16a34a'
  if (score >= 60) return '#ca8a04'
  if (score >= 40) return '#ea580c'
  return '#dc2626'
}

function genId(): string {
  return Math.random().toString(36).substring(2, 10)
}

// ─── ERROR BOUNDARY ─────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── CIRCULAR GAUGE COMPONENT ───────────────────────────────────
function CircularGauge({ value, size = 120, label }: { value: number; size?: number; label: string }) {
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const fillPercent = Math.min(Math.max(value, 0), 100) / 100
  const strokeDashoffset = circumference * (1 - fillPercent)
  const color = getScoreColor(value)
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(35,15%,85%)" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className="transition-all duration-1000" />
      </svg>
      <div className="absolute flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <span className="text-2xl font-bold font-serif" style={{ color }}>{value}</span>
        <span className="text-xs text-muted-foreground">/100</span>
      </div>
      <span className="text-xs font-medium text-muted-foreground mt-1">{label}</span>
    </div>
  )
}

// ─── SIDEBAR NAV ITEM ───────────────────────────────────────────
function NavItem({ icon: Icon, label, active, onClick, collapsed }: { icon: React.ElementType; label: string; active: boolean; onClick: () => void; collapsed: boolean }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${active ? 'bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)] shadow-md' : 'text-[hsl(30,20%,45%)] hover:bg-[hsl(35,20%,88%)] hover:text-[hsl(30,22%,14%)]'}`}>
      <Icon className="w-5 h-5 flex-shrink-0" />
      {!collapsed && <span className="tracking-wide">{label}</span>}
    </button>
  )
}

// ─── METRIC CARD ────────────────────────────────────────────────
function MetricCard({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number; color: string }) {
  return (
    <Card className="border border-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</p>
          <p className="text-xl font-bold font-serif text-foreground">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── MAIN PAGE COMPONENT ────────────────────────────────────────
export default function Page() {
  // ── Navigation ──
  const [activeSection, setActiveSection] = useState<string>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // ── Properties ──
  const [properties, setProperties] = useState<Property[]>(SAMPLE_PROPERTIES)
  const [showAddProperty, setShowAddProperty] = useState(false)
  const [propertyStep, setPropertyStep] = useState(1)
  const [newProperty, setNewProperty] = useState<Partial<Property>>({})
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // ── Applications ──
  const [applications, setApplications] = useState<TenantApplication[]>(SAMPLE_APPLICATIONS)
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)
  const [appSearch, setAppSearch] = useState('')
  const [appFilter, setAppFilter] = useState('all')
  const [screeningLoading, setScreeningLoading] = useState(false)
  const [screeningError, setScreeningError] = useState<string | null>(null)

  // ── Leases ──
  const [leaseStep, setLeaseStep] = useState(1)
  const [leaseFile, setLeaseFile] = useState<File | null>(null)
  const [leaseAnalysis, setLeaseAnalysis] = useState<LeaseAnalysis | null>(null)
  const [leaseAnalysisLoading, setLeaseAnalysisLoading] = useState(false)
  const [leaseAnalysisError, setLeaseAnalysisError] = useState<string | null>(null)
  const [signatureFields, setSignatureFields] = useState<Array<{ id: string; x: number; y: number; label: string }>>([])
  const [signees, setSignees] = useState<Signee[]>([])
  const [newSignee, setNewSignee] = useState({ email: '', phone: '' })
  const [leasePdfUrl, setLeasePdfUrl] = useState<string | null>(null)

  // ── Payments ──
  const [payments, setPayments] = useState<PaymentRecord[]>(SAMPLE_PAYMENTS)
  const [paymentInsights, setPaymentInsights] = useState<PaymentInsights | null>(null)
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insightsError, setInsightsError] = useState<string | null>(null)
  const [insightsPdfUrl, setInsightsPdfUrl] = useState<string | null>(null)
  const [showInsights, setShowInsights] = useState(false)
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all')
  const [showAddPayment, setShowAddPayment] = useState(false)
  const [newPayment, setNewPayment] = useState({ tenantName: '', property: '', amount: '', date: '', status: 'paid' })

  // ── Insurance ──
  const [insuranceActive, setInsuranceActive] = useState(false)
  const [insuranceConfirm, setInsuranceConfirm] = useState(false)

  // ── File input ref ──
  const fileInputRef = useRef<HTMLInputElement>(null)

  const selectedApp = applications.find(a => a.id === selectedAppId) ?? null

  // ── Sections mapping ──
  const sections = [
    { key: 'dashboard', label: 'Dashboard', icon: FiHome },
    { key: 'properties', label: 'Properties', icon: FiMapPin },
    { key: 'applications', label: 'Applications', icon: FiUsers },
    { key: 'leases', label: 'Leases', icon: FiFileText },
    { key: 'wallet', label: 'Wallet', icon: FiCreditCard },
    { key: 'insurance', label: 'Insurance', icon: FiShield },
  ]

  const sectionTitle = sections.find(s => s.key === activeSection)?.label ?? 'Dashboard'

  // ── Copy application link ──
  const handleCopyLink = useCallback(async (propertyId: string) => {
    const link = `${typeof window !== 'undefined' ? window.location.origin : ''}/apply/${propertyId}`
    const ok = await copyToClipboard(link)
    if (ok) {
      setCopiedId(propertyId)
      setTimeout(() => setCopiedId(null), 2000)
    }
  }, [])

  // ── Add property ──
  const handleAddProperty = useCallback(() => {
    const p: Property = {
      id: genId(),
      name: newProperty.name ?? '',
      address: newProperty.address ?? '',
      units: newProperty.units ?? 1,
      rentAmount: newProperty.rentAmount ?? 0,
      propertyType: newProperty.propertyType ?? 'Apartment',
      description: newProperty.description ?? '',
      activeApplications: 0,
    }
    setProperties(prev => [...prev, p])
    setShowAddProperty(false)
    setPropertyStep(1)
    setNewProperty({})
  }, [newProperty])

  // ── Screening agent call ──
  const handleScreening = useCallback(async (app: TenantApplication) => {
    setScreeningLoading(true)
    setScreeningError(null)
    setActiveAgentId(SCREENING_AGENT_ID)
    try {
      const prop = properties.find(p => p.id === app.propertyId)
      const message = `Analyze this tenant application for risk assessment:\n\nTenant Name: ${app.name}\nEmail: ${app.email}\nPhone: ${app.phone}\nMonthly Income: ${app.monthlyIncome}\nEmployer: ${app.employer}\nApplication Date: ${app.applicationDate}\nProperty: ${prop?.name ?? 'Unknown'}\nRent Amount: ${prop?.rentAmount ?? 0}\nProperty Address: ${prop?.address ?? 'Unknown'}`
      const result = await callAIAgent(message, SCREENING_AGENT_ID)
      if (result.success) {
        const d = result?.response?.result
        const screening: ScreeningResult = {
          risk_score: d?.risk_score ?? 0,
          risk_level: d?.risk_level ?? 'Unknown',
          affordability_percentage: d?.affordability_percentage ?? 0,
          affordability_status: d?.affordability_status ?? 'Unknown',
          income_stability: d?.income_stability ?? 'Unknown',
          monthly_income: d?.monthly_income ?? 0,
          rent_to_income_ratio: d?.rent_to_income_ratio ?? 0,
          fraud_flags: Array.isArray(d?.fraud_flags) ? d.fraud_flags : [],
          compliance_flags: Array.isArray(d?.compliance_flags) ? d.compliance_flags : [],
          recommendation: d?.recommendation ?? 'Unknown',
          recommendation_reasoning: d?.recommendation_reasoning ?? '',
          key_findings: Array.isArray(d?.key_findings) ? d.key_findings : [],
          employment_verification: d?.employment_verification ?? 'Unknown',
          rental_history_assessment: d?.rental_history_assessment ?? '',
        }
        let pdfUrl: string | null = null
        const artifacts = result?.module_outputs?.artifact_files
        if (Array.isArray(artifacts) && artifacts.length > 0) {
          pdfUrl = artifacts[0]?.file_url ?? null
        }
        setApplications(prev => prev.map(a => a.id === app.id ? { ...a, screeningResults: screening, screeningPdfUrl: pdfUrl } : a))
      } else {
        setScreeningError(result?.error ?? 'Screening analysis failed')
      }
    } catch (err) {
      setScreeningError('Failed to connect to screening agent')
    } finally {
      setScreeningLoading(false)
      setActiveAgentId(null)
    }
  }, [properties])

  // ── Lease analysis agent call ──
  const handleLeaseAnalysis = useCallback(async () => {
    if (!leaseFile) return
    setLeaseAnalysisLoading(true)
    setLeaseAnalysisError(null)
    setActiveAgentId(LEASE_AGENT_ID)
    try {
      const uploadResult = await uploadFiles(leaseFile)
      if (!uploadResult.success) {
        setLeaseAnalysisError('Failed to upload lease document')
        return
      }
      const assetIds = uploadResult.asset_ids
      const message = 'Analyze this lease document. Extract all key terms including rent amount, duration, penalties, deposit, clauses, and flag any concerns or missing standard clauses.'
      const result = await callAIAgent(message, LEASE_AGENT_ID, { assets: assetIds })
      if (result.success) {
        const d = result?.response?.result
        const analysis: LeaseAnalysis = {
          rent_amount: d?.rent_amount ?? 0,
          currency: d?.currency ?? 'USD',
          lease_duration_months: d?.lease_duration_months ?? 0,
          start_date: d?.start_date ?? '',
          end_date: d?.end_date ?? '',
          deposit_amount: d?.deposit_amount ?? 0,
          penalties: Array.isArray(d?.penalties) ? d.penalties : [],
          key_clauses: Array.isArray(d?.key_clauses) ? d.key_clauses : [],
          flagged_concerns: Array.isArray(d?.flagged_concerns) ? d.flagged_concerns : [],
          missing_clauses: Array.isArray(d?.missing_clauses) ? d.missing_clauses : [],
          plain_language_summary: d?.plain_language_summary ?? '',
          overall_assessment: d?.overall_assessment ?? '',
        }
        setLeaseAnalysis(analysis)
      } else {
        setLeaseAnalysisError(result?.error ?? 'Lease analysis failed')
      }
    } catch (err) {
      setLeaseAnalysisError('Failed to connect to lease review agent')
    } finally {
      setLeaseAnalysisLoading(false)
      setActiveAgentId(null)
    }
  }, [leaseFile])

  // ── Payment insights agent call ──
  const handlePaymentInsights = useCallback(async () => {
    setInsightsLoading(true)
    setInsightsError(null)
    setActiveAgentId(PAYMENT_AGENT_ID)
    try {
      const paymentSummary = payments.map(p => `${p.date} | ${p.tenantName} | ${p.property} | ${p.amount} | ${p.status}`).join('\n')
      const message = `Analyze these payment records and provide collection insights:\n\n${paymentSummary}`
      const result = await callAIAgent(message, PAYMENT_AGENT_ID)
      if (result.success) {
        const d = result?.response?.result
        const insights: PaymentInsights = {
          total_collected: d?.total_collected ?? 0,
          total_outstanding: d?.total_outstanding ?? 0,
          collection_rate: d?.collection_rate ?? 0,
          on_time_rate: d?.on_time_rate ?? 0,
          average_days_late: d?.average_days_late ?? 0,
          total_tenants: d?.total_tenants ?? 0,
          late_payers: Array.isArray(d?.late_payers) ? d.late_payers : [],
          monthly_summary: Array.isArray(d?.monthly_summary) ? d.monthly_summary : [],
          patterns: Array.isArray(d?.patterns) ? d.patterns : [],
          recommendations: Array.isArray(d?.recommendations) ? d.recommendations : [],
          health_score: d?.health_score ?? 0,
          health_status: d?.health_status ?? 'Unknown',
        }
        setPaymentInsights(insights)
        setShowInsights(true)
        let pdfUrl: string | null = null
        const artifacts = result?.module_outputs?.artifact_files
        if (Array.isArray(artifacts) && artifacts.length > 0) {
          pdfUrl = artifacts[0]?.file_url ?? null
        }
        setInsightsPdfUrl(pdfUrl)
      } else {
        setInsightsError(result?.error ?? 'Payment insights analysis failed')
      }
    } catch (err) {
      setInsightsError('Failed to connect to payment insights agent')
    } finally {
      setInsightsLoading(false)
      setActiveAgentId(null)
    }
  }, [payments])

  // ── Add payment ──
  const handleAddPayment = useCallback(() => {
    const p: PaymentRecord = {
      id: genId(),
      date: newPayment.date || '2025-02-01',
      tenantName: newPayment.tenantName,
      property: newPayment.property,
      amount: parseFloat(newPayment.amount) || 0,
      status: newPayment.status as PaymentRecord['status'],
    }
    setPayments(prev => [p, ...prev])
    setShowAddPayment(false)
    setNewPayment({ tenantName: '', property: '', amount: '', date: '', status: 'paid' })
  }, [newPayment])

  // ── Filtered data ──
  const filteredApps = applications.filter(a => {
    const matchSearch = a.name.toLowerCase().includes(appSearch.toLowerCase()) || a.email.toLowerCase().includes(appSearch.toLowerCase())
    const matchFilter = appFilter === 'all' || a.status === appFilter
    return matchSearch && matchFilter
  })

  const filteredPayments = payments.filter(p => paymentStatusFilter === 'all' || p.status === paymentStatusFilter)

  const walletBalance = payments.filter(p => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0)
  const pendingAmount = payments.filter(p => p.status === 'pending' || p.status === 'overdue').reduce((sum, p) => sum + p.amount, 0)

  // ─── RENDER ──────────────────────────────────────────────────
  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground flex">
        {/* ── MOBILE OVERLAY ── */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
        )}

        {/* ── SIDEBAR ── */}
        <aside className={`fixed lg:static inset-y-0 left-0 z-50 flex flex-col bg-[hsl(35,25%,90%)] border-r border-[hsl(35,20%,85%)] transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-60'} ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
          {/* Logo */}
          <div className="p-4 flex items-center justify-between border-b border-[hsl(35,20%,85%)]">
            {!sidebarCollapsed && (
              <h1 className="font-serif text-xl font-bold text-[hsl(27,61%,26%)] tracking-wide">OTO~Let</h1>
            )}
            <button onClick={() => { setSidebarCollapsed(!sidebarCollapsed); setMobileMenuOpen(false) }} className="p-1.5 rounded-lg hover:bg-[hsl(35,20%,88%)] text-[hsl(30,20%,45%)]">
              {sidebarCollapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 p-3 space-y-1">
            {sections.map(s => (
              <NavItem key={s.key} icon={s.icon} label={s.label} active={activeSection === s.key} onClick={() => { setActiveSection(s.key); setMobileMenuOpen(false) }} collapsed={sidebarCollapsed} />
            ))}
          </nav>

          {/* Agent Status */}
          {!sidebarCollapsed && (
            <div className="p-3 border-t border-[hsl(35,20%,85%)]">
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">AI Agents</p>
              <div className="space-y-1.5">
                {AGENTS.map(agent => (
                  <div key={agent.id} className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
                    <span className="text-xs text-muted-foreground truncate">{agent.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* ── MAIN CONTENT ── */}
        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* ── HEADER ── */}
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 lg:px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-secondary">
                <FiMenu className="w-5 h-5" />
              </button>
              <h2 className="font-serif text-lg font-semibold text-foreground tracking-wide">{sectionTitle}</h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
              </div>
              <button className="p-2 rounded-lg hover:bg-secondary relative">
                <FiBell className="w-5 h-5 text-muted-foreground" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[hsl(0,84%,60%)] rounded-full" />
              </button>
              <div className="w-8 h-8 rounded-full bg-[hsl(27,61%,26%)] flex items-center justify-center">
                <FiUser className="w-4 h-4 text-[hsl(35,29%,98%)]" />
              </div>
            </div>
          </header>

          {/* ── SCROLLABLE MAIN ── */}
          <main className="flex-1 overflow-y-auto p-4 lg:p-6">

            {/* ══════════════════════ DASHBOARD ══════════════════════ */}
            {activeSection === 'dashboard' && (
              <div className="space-y-6 max-w-7xl mx-auto">
                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <MetricCard icon={FiMapPin} label="Properties" value={properties.length} color="bg-[hsl(27,61%,26%)]/10 text-[hsl(27,61%,26%)]" />
                  <MetricCard icon={FiUsers} label="Pending Apps" value={applications.filter(a => a.status === 'pending').length} color="bg-amber-100 text-amber-700" />
                  <MetricCard icon={FiFileText} label="Active Leases" value={applications.filter(a => a.status === 'approved').length} color="bg-green-100 text-green-700" />
                  <MetricCard icon={FiDollarSign} label="Wallet Balance" value={formatCurrency(walletBalance)} color="bg-emerald-100 text-emerald-700" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Recent Applications */}
                  <Card className="border border-border">
                    <CardHeader className="pb-3">
                      <CardTitle className="font-serif text-base">Recent Applications</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {(sampleDataOn ? applications : applications).slice(0, 5).map(app => (
                          <div key={app.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer" onClick={() => { setActiveSection('applications'); setSelectedAppId(app.id) }}>
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-[hsl(27,61%,26%)]/10 flex items-center justify-center">
                                <FiUser className="w-4 h-4 text-[hsl(27,61%,26%)]" />
                              </div>
                              <div>
                                <p className="text-sm font-medium">{app.name}</p>
                                <p className="text-xs text-muted-foreground">{properties.find(p => p.id === app.propertyId)?.name ?? 'Unknown'}</p>
                              </div>
                            </div>
                            <Badge variant="outline" className={`text-xs ${getStatusColor(app.status)}`}>{app.status}</Badge>
                          </div>
                        ))}
                        {applications.length === 0 && (
                          <p className="text-sm text-muted-foreground text-center py-4">No applications yet</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Recent Payments */}
                  <Card className="border border-border">
                    <CardHeader className="pb-3">
                      <CardTitle className="font-serif text-base">Recent Payments</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {(sampleDataOn ? payments : payments).slice(0, 5).map(pay => (
                          <div key={pay.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center">
                                <FiDollarSign className="w-4 h-4 text-emerald-700" />
                              </div>
                              <div>
                                <p className="text-sm font-medium">{pay.tenantName}</p>
                                <p className="text-xs text-muted-foreground">{pay.date}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold">{formatCurrency(pay.amount)}</p>
                              <Badge variant="outline" className={`text-xs ${getStatusColor(pay.status)}`}>{pay.status}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Insurance Banner */}
                <Card className={`border ${insuranceActive ? 'border-green-300 bg-green-50/50' : 'border-amber-300 bg-amber-50/50'}`}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FiShield className={`w-6 h-6 ${insuranceActive ? 'text-green-600' : 'text-amber-600'}`} />
                      <div>
                        <p className="text-sm font-semibold">{insuranceActive ? 'Insurance Active' : 'Protect Your Investment'}</p>
                        <p className="text-xs text-muted-foreground">{insuranceActive ? 'Your properties are covered' : 'Get rental insurance coverage for your properties'}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setActiveSection('insurance')} className="border-[hsl(27,61%,26%)] text-[hsl(27,61%,26%)] hover:bg-[hsl(27,61%,26%)] hover:text-[hsl(35,29%,98%)]">
                      {insuranceActive ? 'View Details' : 'Learn More'}
                    </Button>
                  </CardContent>
                </Card>

                {/* Add Property FAB */}
                <button onClick={() => { setActiveSection('properties'); setShowAddProperty(true) }} className="fixed bottom-24 right-6 w-14 h-14 rounded-full bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)] shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center justify-center z-20">
                  <FiPlus className="w-6 h-6" />
                </button>
              </div>
            )}

            {/* ══════════════════════ PROPERTIES ══════════════════════ */}
            {activeSection === 'properties' && (
              <div className="space-y-6 max-w-7xl mx-auto">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">{properties.length} properties managed</p>
                  <Button onClick={() => setShowAddProperty(true)} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)] hover:bg-[hsl(27,61%,30%)]">
                    <FiPlus className="w-4 h-4 mr-2" /> Add Property
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {properties.map(prop => (
                    <Card key={prop.id} className="border border-border hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-2">
                        <CardTitle className="font-serif text-base">{prop.name}</CardTitle>
                        <CardDescription className="flex items-center gap-1 text-xs">
                          <FiMapPin className="w-3 h-3" /> {prop.address}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Units</span>
                          <span className="font-medium">{prop.units}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Rent</span>
                          <span className="font-medium">{formatCurrency(prop.rentAmount)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Applications</span>
                          <Badge variant="outline" className="text-xs">{prop.activeApplications}</Badge>
                        </div>
                        <Separator />
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={() => handleCopyLink(prop.id)}>
                            {copiedId === prop.id ? <><FiCheck className="w-3 h-3 mr-1" /> Copied!</> : <><FiCopy className="w-3 h-3 mr-1" /> Copy Link</>}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {properties.length === 0 && (
                  <Card className="border border-dashed border-border">
                    <CardContent className="p-12 text-center">
                      <FiMapPin className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                      <h3 className="font-serif text-lg font-semibold mb-2">No Properties Yet</h3>
                      <p className="text-sm text-muted-foreground mb-4">Add your first property to start managing tenants</p>
                      <Button onClick={() => setShowAddProperty(true)} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                        <FiPlus className="w-4 h-4 mr-2" /> Add Property
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Add Property Dialog */}
                <Dialog open={showAddProperty} onOpenChange={setShowAddProperty}>
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="font-serif">Add New Property - Step {propertyStep} of 4</DialogTitle>
                    </DialogHeader>
                    <Progress value={propertyStep * 25} className="h-1.5 mb-4" />

                    {propertyStep === 1 && (
                      <div className="space-y-4">
                        <div>
                          <Label>Property Name</Label>
                          <Input placeholder="e.g. Sandton Heights" value={newProperty.name ?? ''} onChange={e => setNewProperty(prev => ({ ...prev, name: e.target.value }))} />
                        </div>
                        <div>
                          <Label>Address</Label>
                          <Input placeholder="Full street address" value={newProperty.address ?? ''} onChange={e => setNewProperty(prev => ({ ...prev, address: e.target.value }))} />
                        </div>
                      </div>
                    )}
                    {propertyStep === 2 && (
                      <div className="space-y-4">
                        <div>
                          <Label>Number of Units</Label>
                          <Input type="number" placeholder="e.g. 8" value={newProperty.units ?? ''} onChange={e => setNewProperty(prev => ({ ...prev, units: parseInt(e.target.value) || 0 }))} />
                        </div>
                        <div>
                          <Label>Monthly Rent Amount</Label>
                          <Input type="number" placeholder="e.g. 15000" value={newProperty.rentAmount ?? ''} onChange={e => setNewProperty(prev => ({ ...prev, rentAmount: parseFloat(e.target.value) || 0 }))} />
                        </div>
                        <div>
                          <Label>Property Type</Label>
                          <Select value={newProperty.propertyType ?? ''} onValueChange={v => setNewProperty(prev => ({ ...prev, propertyType: v }))}>
                            <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Apartment Complex">Apartment Complex</SelectItem>
                              <SelectItem value="Residential Block">Residential Block</SelectItem>
                              <SelectItem value="Townhouse Complex">Townhouse Complex</SelectItem>
                              <SelectItem value="Single Unit">Single Unit</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                    {propertyStep === 3 && (
                      <div>
                        <Label>Description</Label>
                        <Textarea placeholder="Describe the property..." rows={5} value={newProperty.description ?? ''} onChange={e => setNewProperty(prev => ({ ...prev, description: e.target.value }))} />
                      </div>
                    )}
                    {propertyStep === 4 && (
                      <div className="space-y-3">
                        <h4 className="font-serif font-semibold">Review Property Details</h4>
                        <div className="rounded-lg bg-secondary/50 p-4 space-y-2 text-sm">
                          <p><span className="text-muted-foreground">Name:</span> {newProperty.name ?? '-'}</p>
                          <p><span className="text-muted-foreground">Address:</span> {newProperty.address ?? '-'}</p>
                          <p><span className="text-muted-foreground">Units:</span> {newProperty.units ?? '-'}</p>
                          <p><span className="text-muted-foreground">Rent:</span> {newProperty.rentAmount ?? '-'}</p>
                          <p><span className="text-muted-foreground">Type:</span> {newProperty.propertyType ?? '-'}</p>
                          <p><span className="text-muted-foreground">Description:</span> {newProperty.description ?? '-'}</p>
                        </div>
                      </div>
                    )}

                    <DialogFooter className="flex gap-2">
                      {propertyStep > 1 && (
                        <Button variant="outline" onClick={() => setPropertyStep(s => s - 1)}>Back</Button>
                      )}
                      {propertyStep < 4 ? (
                        <Button onClick={() => setPropertyStep(s => s + 1)} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">Next</Button>
                      ) : (
                        <Button onClick={handleAddProperty} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">Add Property</Button>
                      )}
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {/* ══════════════════════ APPLICATIONS ══════════════════════ */}
            {activeSection === 'applications' && (
              <div className="flex flex-col lg:flex-row gap-6 max-w-7xl mx-auto h-[calc(100vh-8rem)]">
                {/* Left: Applications List */}
                <div className="w-full lg:w-80 flex-shrink-0 space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input placeholder="Search applicants..." className="pl-9 text-sm" value={appSearch} onChange={e => setAppSearch(e.target.value)} />
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {['all', 'pending', 'approved', 'declined'].map(f => (
                      <button key={f} onClick={() => setAppFilter(f)} className={`text-xs px-2.5 py-1 rounded-full capitalize transition-colors ${appFilter === f ? 'bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}>{f}</button>
                    ))}
                  </div>
                  <ScrollArea className="h-[calc(100vh-16rem)]">
                    <div className="space-y-2 pr-2">
                      {filteredApps.map(app => (
                        <Card key={app.id} className={`cursor-pointer transition-all hover:shadow-md ${selectedAppId === app.id ? 'ring-2 ring-[hsl(27,61%,26%)] border-[hsl(27,61%,26%)]' : 'border-border'}`} onClick={() => setSelectedAppId(app.id)}>
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium">{app.name}</p>
                                <p className="text-xs text-muted-foreground">{app.applicationDate}</p>
                              </div>
                              <Badge variant="outline" className={`text-xs ${getStatusColor(app.status)}`}>{app.status}</Badge>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                      {filteredApps.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-8">No matching applications</p>
                      )}
                    </div>
                  </ScrollArea>
                </div>

                {/* Right: Application Detail */}
                <div className="flex-1 min-w-0">
                  {selectedApp ? (
                    <ScrollArea className="h-[calc(100vh-8rem)]">
                      <div className="space-y-4 pr-4">
                        {/* Tenant Summary */}
                        <Card className="border border-border">
                          <CardContent className="p-5">
                            <div className="flex items-start gap-4">
                              <div className="w-14 h-14 rounded-full bg-[hsl(27,61%,26%)]/10 flex items-center justify-center flex-shrink-0">
                                <FiUser className="w-7 h-7 text-[hsl(27,61%,26%)]" />
                              </div>
                              <div className="flex-1">
                                <h3 className="font-serif text-lg font-bold">{selectedApp.name}</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                                  <p className="text-sm text-muted-foreground flex items-center gap-1.5"><FiMail className="w-3.5 h-3.5" /> {selectedApp.email}</p>
                                  <p className="text-sm text-muted-foreground flex items-center gap-1.5"><FiPhone className="w-3.5 h-3.5" /> {selectedApp.phone}</p>
                                  <p className="text-sm text-muted-foreground flex items-center gap-1.5"><FiCalendar className="w-3.5 h-3.5" /> Applied: {selectedApp.applicationDate}</p>
                                  <p className="text-sm text-muted-foreground flex items-center gap-1.5"><FiDollarSign className="w-3.5 h-3.5" /> Income: {formatCurrency(selectedApp.monthlyIncome)}</p>
                                </div>
                              </div>
                              <Badge variant="outline" className={`${getStatusColor(selectedApp.status)} text-sm`}>{selectedApp.status}</Badge>
                            </div>
                          </CardContent>
                        </Card>

                        {/* Tabs */}
                        <Tabs defaultValue="info">
                          <TabsList className="w-full justify-start bg-secondary/50">
                            <TabsTrigger value="info" className="text-xs">Application Info</TabsTrigger>
                            <TabsTrigger value="screening" className="text-xs">Screening Results</TabsTrigger>
                            <TabsTrigger value="docs" className="text-xs">Documents</TabsTrigger>
                          </TabsList>

                          <TabsContent value="info" className="mt-4">
                            <Card className="border border-border">
                              <CardContent className="p-5 space-y-3">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Employer</p>
                                    <p className="text-sm font-medium mt-0.5">{selectedApp.employer}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Monthly Income</p>
                                    <p className="text-sm font-medium mt-0.5">{formatCurrency(selectedApp.monthlyIncome)}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Property</p>
                                    <p className="text-sm font-medium mt-0.5">{properties.find(p => p.id === selectedApp.propertyId)?.name ?? 'Unknown'}</p>
                                  </div>
                                  <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Status</p>
                                    <Badge variant="outline" className={`text-xs mt-0.5 ${getStatusColor(selectedApp.status)}`}>{selectedApp.status}</Badge>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          </TabsContent>

                          <TabsContent value="screening" className="mt-4 space-y-4">
                            {!selectedApp.screeningResults && !screeningLoading && (
                              <Card className="border border-dashed border-border">
                                <CardContent className="p-8 text-center">
                                  <FiActivity className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                                  <h3 className="font-serif text-lg font-semibold mb-2">No Screening Results</h3>
                                  <p className="text-sm text-muted-foreground mb-4">Run the AI-powered screening to get risk assessment, fraud detection, and recommendations</p>
                                  <Button onClick={() => handleScreening(selectedApp)} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                                    <FiEye className="w-4 h-4 mr-2" /> Run Screening Analysis
                                  </Button>
                                  {screeningError && <p className="text-sm text-red-600 mt-3 flex items-center justify-center gap-1"><FiAlertCircle className="w-4 h-4" /> {screeningError}</p>}
                                </CardContent>
                              </Card>
                            )}

                            {screeningLoading && (
                              <Card className="border border-border">
                                <CardContent className="p-8">
                                  <div className="text-center mb-6">
                                    <FiLoader className="w-8 h-8 mx-auto text-[hsl(27,61%,26%)] animate-spin mb-3" />
                                    <p className="text-sm font-medium">Analyzing tenant application...</p>
                                    <p className="text-xs text-muted-foreground mt-1">This may take a moment</p>
                                  </div>
                                  <div className="space-y-3">
                                    <Skeleton className="h-4 w-3/4" />
                                    <Skeleton className="h-4 w-1/2" />
                                    <Skeleton className="h-20 w-full" />
                                    <Skeleton className="h-4 w-2/3" />
                                  </div>
                                </CardContent>
                              </Card>
                            )}

                            {selectedApp.screeningResults && (
                              <>
                                {/* Risk & Recommendation Banner */}
                                <Card className={`border-2 ${selectedApp.screeningResults.recommendation?.toLowerCase() === 'approve' ? 'border-green-300 bg-green-50/50' : selectedApp.screeningResults.recommendation?.toLowerCase() === 'caution' ? 'border-amber-300 bg-amber-50/50' : 'border-red-300 bg-red-50/50'}`}>
                                  <CardContent className="p-5">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        {selectedApp.screeningResults.recommendation?.toLowerCase() === 'approve' ? <FiCheckCircle className="w-7 h-7 text-green-600" /> : selectedApp.screeningResults.recommendation?.toLowerCase() === 'caution' ? <FiAlertTriangle className="w-7 h-7 text-amber-600" /> : <FiX className="w-7 h-7 text-red-600" />}
                                        <div>
                                          <p className="text-lg font-serif font-bold capitalize">{selectedApp.screeningResults.recommendation}</p>
                                          <p className="text-sm text-muted-foreground">Recommendation</p>
                                        </div>
                                      </div>
                                      {selectedApp.screeningPdfUrl && (
                                        <a href={selectedApp.screeningPdfUrl} target="_blank" rel="noopener noreferrer">
                                          <Button variant="outline" size="sm"><FiDownload className="w-3 h-3 mr-1" /> Download PDF</Button>
                                        </a>
                                      )}
                                    </div>
                                    {selectedApp.screeningResults.recommendation_reasoning && (
                                      <div className="mt-3 p-3 rounded-lg bg-white/50">
                                        {renderMarkdown(selectedApp.screeningResults.recommendation_reasoning)}
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>

                                {/* Scores Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                  {/* Risk Score */}
                                  <Card className="border border-border">
                                    <CardContent className="p-5 flex flex-col items-center relative">
                                      <CircularGauge value={selectedApp.screeningResults.risk_score} label="Risk Score" />
                                      <Badge variant="outline" className={`mt-2 ${getStatusColor(selectedApp.screeningResults.risk_level)}`}>{selectedApp.screeningResults.risk_level}</Badge>
                                    </CardContent>
                                  </Card>

                                  {/* Affordability */}
                                  <Card className="border border-border">
                                    <CardContent className="p-5">
                                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Affordability</p>
                                      <p className="text-2xl font-bold font-serif">{selectedApp.screeningResults.affordability_percentage}%</p>
                                      <Progress value={selectedApp.screeningResults.affordability_percentage} className="h-2 mt-2" />
                                      <Badge variant="outline" className={`mt-2 ${getStatusColor(selectedApp.screeningResults.affordability_status)}`}>{selectedApp.screeningResults.affordability_status}</Badge>
                                    </CardContent>
                                  </Card>

                                  {/* Income */}
                                  <Card className="border border-border">
                                    <CardContent className="p-5">
                                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Income Details</p>
                                      <p className="text-lg font-bold font-serif">{formatCurrency(selectedApp.screeningResults.monthly_income)}</p>
                                      <p className="text-xs text-muted-foreground mt-1">Monthly Income</p>
                                      <Separator className="my-2" />
                                      <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Ratio</span>
                                        <span className="font-medium">{selectedApp.screeningResults.rent_to_income_ratio}%</span>
                                      </div>
                                      <div className="flex justify-between text-sm mt-1">
                                        <span className="text-muted-foreground">Stability</span>
                                        <Badge variant="outline" className={`text-xs ${getStatusColor(selectedApp.screeningResults.income_stability)}`}>{selectedApp.screeningResults.income_stability}</Badge>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Flags */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <Card className="border border-border">
                                    <CardHeader className="pb-2">
                                      <CardTitle className="text-sm flex items-center gap-2"><FiAlertTriangle className="w-4 h-4 text-amber-500" /> Fraud Flags</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      {selectedApp.screeningResults.fraud_flags.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                          {selectedApp.screeningResults.fraud_flags.map((flag, i) => (
                                            <Badge key={i} variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs">{flag}</Badge>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-sm text-green-600 flex items-center gap-1"><FiCheckCircle className="w-3.5 h-3.5" /> No fraud flags detected</p>
                                      )}
                                    </CardContent>
                                  </Card>
                                  <Card className="border border-border">
                                    <CardHeader className="pb-2">
                                      <CardTitle className="text-sm flex items-center gap-2"><FiInfo className="w-4 h-4 text-blue-500" /> Compliance Flags</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      {selectedApp.screeningResults.compliance_flags.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                          {selectedApp.screeningResults.compliance_flags.map((flag, i) => (
                                            <Badge key={i} variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-xs">{flag}</Badge>
                                          ))}
                                        </div>
                                      ) : (
                                        <p className="text-sm text-green-600 flex items-center gap-1"><FiCheckCircle className="w-3.5 h-3.5" /> All compliant</p>
                                      )}
                                    </CardContent>
                                  </Card>
                                </div>

                                {/* Key Findings & Employment/Rental */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <Card className="border border-border">
                                    <CardHeader className="pb-2">
                                      <CardTitle className="text-sm">Key Findings</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                      {selectedApp.screeningResults.key_findings.length > 0 ? (
                                        <ul className="space-y-1.5">
                                          {selectedApp.screeningResults.key_findings.map((f, i) => (
                                            <li key={i} className="text-sm flex items-start gap-2">
                                              <FiChevronRight className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[hsl(27,61%,26%)]" />
                                              <span>{f}</span>
                                            </li>
                                          ))}
                                        </ul>
                                      ) : <p className="text-sm text-muted-foreground">No findings</p>}
                                    </CardContent>
                                  </Card>
                                  <Card className="border border-border">
                                    <CardHeader className="pb-2">
                                      <CardTitle className="text-sm">Verification</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                      <div>
                                        <p className="text-xs text-muted-foreground uppercase tracking-wider">Employment</p>
                                        <p className="text-sm mt-0.5">{selectedApp.screeningResults.employment_verification}</p>
                                      </div>
                                      <Separator />
                                      <div>
                                        <p className="text-xs text-muted-foreground uppercase tracking-wider">Rental History</p>
                                        <p className="text-sm mt-0.5">{selectedApp.screeningResults.rental_history_assessment}</p>
                                      </div>
                                    </CardContent>
                                  </Card>
                                </div>
                              </>
                            )}
                          </TabsContent>

                          <TabsContent value="docs" className="mt-4">
                            <Card className="border border-dashed border-border">
                              <CardContent className="p-8 text-center">
                                <FiPaperclip className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
                                <h3 className="font-serif text-lg font-semibold mb-2">No Documents</h3>
                                <p className="text-sm text-muted-foreground">Tenant documents will appear here once uploaded</p>
                              </CardContent>
                            </Card>
                          </TabsContent>
                        </Tabs>
                      </div>
                    </ScrollArea>
                  ) : (
                    <Card className="border border-dashed border-border h-full">
                      <CardContent className="p-12 flex flex-col items-center justify-center h-full">
                        <FiUsers className="w-16 h-16 text-muted-foreground/30 mb-4" />
                        <h3 className="font-serif text-lg font-semibold mb-2">Select an Application</h3>
                        <p className="text-sm text-muted-foreground text-center">Choose an application from the list to view details and run screening analysis</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {/* ══════════════════════ LEASES ══════════════════════ */}
            {activeSection === 'leases' && (
              <div className="space-y-6 max-w-4xl mx-auto">
                {/* Step indicator */}
                <div className="flex items-center justify-center gap-2 mb-6">
                  {['Upload & Analyze', 'Mark Fields', 'Add Signees', 'Review', 'Track'].map((label, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${leaseStep === i + 1 ? 'bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]' : leaseStep > i + 1 ? 'bg-green-500 text-white' : 'bg-secondary text-muted-foreground'}`}>{leaseStep > i + 1 ? <FiCheck className="w-3.5 h-3.5" /> : i + 1}</div>
                      <span className={`text-xs hidden sm:inline ${leaseStep === i + 1 ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>{label}</span>
                      {i < 4 && <div className={`w-8 h-px ${leaseStep > i + 1 ? 'bg-green-500' : 'bg-border'}`} />}
                    </div>
                  ))}
                </div>

                {/* Step 1: Upload & Analyze */}
                {leaseStep === 1 && (
                  <Card className="border border-border">
                    <CardHeader>
                      <CardTitle className="font-serif">Upload Lease Document</CardTitle>
                      <CardDescription>Upload a lease agreement for AI-powered analysis</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-[hsl(27,61%,26%)]/50 transition-colors cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                        <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) setLeaseFile(f) }} />
                        <FiUpload className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
                        {leaseFile ? (
                          <div>
                            <p className="text-sm font-medium">{leaseFile.name}</p>
                            <p className="text-xs text-muted-foreground mt-1">{(leaseFile.size / 1024).toFixed(1)} KB</p>
                          </div>
                        ) : (
                          <div>
                            <p className="text-sm font-medium">Click to upload lease document</p>
                            <p className="text-xs text-muted-foreground mt-1">PDF, DOC, or DOCX</p>
                          </div>
                        )}
                      </div>

                      {leaseFile && !leaseAnalysis && !leaseAnalysisLoading && (
                        <Button onClick={handleLeaseAnalysis} className="w-full bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                          <FiEye className="w-4 h-4 mr-2" /> Analyze Lease
                        </Button>
                      )}

                      {leaseAnalysisLoading && (
                        <div className="text-center py-6">
                          <FiLoader className="w-8 h-8 mx-auto text-[hsl(27,61%,26%)] animate-spin mb-3" />
                          <p className="text-sm font-medium">Analyzing lease document...</p>
                          <p className="text-xs text-muted-foreground mt-1">Extracting key terms and flagging concerns</p>
                          <div className="space-y-2 mt-4">
                            <Skeleton className="h-4 w-3/4 mx-auto" />
                            <Skeleton className="h-4 w-1/2 mx-auto" />
                            <Skeleton className="h-16 w-full" />
                          </div>
                        </div>
                      )}

                      {leaseAnalysisError && (
                        <p className="text-sm text-red-600 flex items-center gap-1"><FiAlertCircle className="w-4 h-4" /> {leaseAnalysisError}</p>
                      )}

                      {leaseAnalysis && (
                        <div className="space-y-4 mt-4">
                          {/* Key Terms */}
                          <Card className="border border-border bg-secondary/30">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-sm font-serif">Key Terms</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                <div className="p-2 rounded-lg bg-background">
                                  <p className="text-xs text-muted-foreground">Rent</p>
                                  <p className="text-sm font-semibold">{leaseAnalysis.currency} {formatCurrency(leaseAnalysis.rent_amount)}</p>
                                </div>
                                <div className="p-2 rounded-lg bg-background">
                                  <p className="text-xs text-muted-foreground">Duration</p>
                                  <p className="text-sm font-semibold">{leaseAnalysis.lease_duration_months} months</p>
                                </div>
                                <div className="p-2 rounded-lg bg-background">
                                  <p className="text-xs text-muted-foreground">Deposit</p>
                                  <p className="text-sm font-semibold">{leaseAnalysis.currency} {formatCurrency(leaseAnalysis.deposit_amount)}</p>
                                </div>
                                <div className="p-2 rounded-lg bg-background">
                                  <p className="text-xs text-muted-foreground">Start</p>
                                  <p className="text-sm font-semibold">{leaseAnalysis.start_date || '-'}</p>
                                </div>
                                <div className="p-2 rounded-lg bg-background">
                                  <p className="text-xs text-muted-foreground">End</p>
                                  <p className="text-sm font-semibold">{leaseAnalysis.end_date || '-'}</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Penalties */}
                          {leaseAnalysis.penalties.length > 0 && (
                            <Card className="border border-border bg-secondary/30">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-serif">Penalties</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-2">
                                  {leaseAnalysis.penalties.map((p, i) => (
                                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-background text-sm">
                                      <div>
                                        <p className="font-medium">{p?.type ?? 'Unknown'}</p>
                                        <p className="text-xs text-muted-foreground">{p?.description ?? ''}</p>
                                      </div>
                                      <span className="font-semibold text-red-600">{p?.amount ?? '-'}</span>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Key Clauses */}
                          {leaseAnalysis.key_clauses.length > 0 && (
                            <Card className="border border-border bg-secondary/30">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-serif">Key Clauses</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-2">
                                  {leaseAnalysis.key_clauses.map((c, i) => (
                                    <div key={i} className="p-2 rounded-lg bg-background">
                                      <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium">{c?.clause_name ?? 'Unknown'}</p>
                                        <Badge variant="outline" className={`text-xs ${getStatusColor(c?.risk_level ?? '')}`}>{c?.risk_level ?? 'Unknown'}</Badge>
                                      </div>
                                      <p className="text-xs text-muted-foreground mt-1">{c?.summary ?? ''}</p>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Flagged Concerns */}
                          {leaseAnalysis.flagged_concerns.length > 0 && (
                            <Card className="border border-amber-300 bg-amber-50/30">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-serif flex items-center gap-2"><FiAlertTriangle className="w-4 h-4 text-amber-500" /> Flagged Concerns</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-2">
                                  {leaseAnalysis.flagged_concerns.map((fc, i) => (
                                    <div key={i} className="p-2 rounded-lg bg-background">
                                      <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium">{fc?.concern ?? 'Unknown'}</p>
                                        <Badge variant="outline" className={`text-xs ${getStatusColor(fc?.severity ?? '')}`}>{fc?.severity ?? 'Unknown'}</Badge>
                                      </div>
                                      <p className="text-xs text-muted-foreground mt-1">{fc?.suggestion ?? ''}</p>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Missing Clauses */}
                          {leaseAnalysis.missing_clauses.length > 0 && (
                            <Card className="border border-red-300 bg-red-50/30">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-serif flex items-center gap-2"><FiAlertCircle className="w-4 h-4 text-red-500" /> Missing Clauses</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="flex flex-wrap gap-1.5">
                                  {leaseAnalysis.missing_clauses.map((mc, i) => (
                                    <Badge key={i} variant="outline" className="bg-red-50 text-red-700 border-red-200 text-xs">{mc}</Badge>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Summary & Assessment */}
                          {leaseAnalysis.plain_language_summary && (
                            <Card className="border border-border bg-secondary/30">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-serif">Plain Language Summary</CardTitle>
                              </CardHeader>
                              <CardContent>{renderMarkdown(leaseAnalysis.plain_language_summary)}</CardContent>
                            </Card>
                          )}
                          {leaseAnalysis.overall_assessment && (
                            <Card className="border border-border bg-secondary/30">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-serif">Overall Assessment</CardTitle>
                              </CardHeader>
                              <CardContent>{renderMarkdown(leaseAnalysis.overall_assessment)}</CardContent>
                            </Card>
                          )}

                          <Button onClick={() => setLeaseStep(2)} className="w-full bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                            Continue to Field Marking <FiArrowRight className="w-4 h-4 ml-2" />
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Step 2: Mark Signature Fields */}
                {leaseStep === 2 && (
                  <Card className="border border-border">
                    <CardHeader>
                      <CardTitle className="font-serif">Mark Signature Fields</CardTitle>
                      <CardDescription>Click on the document to add signature field positions</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="relative w-full h-96 bg-white rounded-lg border border-border overflow-hidden cursor-crosshair" onClick={(e) => { const rect = e.currentTarget.getBoundingClientRect(); const x = ((e.clientX - rect.left) / rect.width * 100); const y = ((e.clientY - rect.top) / rect.height * 100); setSignatureFields(prev => [...prev, { id: genId(), x, y, label: `Signature ${prev.length + 1}` }]) }}>
                        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/30">
                          <div className="text-center">
                            <FiFileText className="w-16 h-16 mx-auto mb-2" />
                            <p className="text-sm">Document Preview</p>
                            <p className="text-xs">Click to add signature fields</p>
                          </div>
                        </div>
                        {signatureFields.map(sf => (
                          <div key={sf.id} className="absolute w-32 h-10 border-2 border-[hsl(27,61%,26%)] rounded bg-[hsl(27,61%,26%)]/10 flex items-center justify-center" style={{ left: `${sf.x}%`, top: `${sf.y}%`, transform: 'translate(-50%, -50%)' }}>
                            <span className="text-xs font-medium text-[hsl(27,61%,26%)]">{sf.label}</span>
                            <button onClick={(e) => { e.stopPropagation(); setSignatureFields(prev => prev.filter(f => f.id !== sf.id)) }} className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center">
                              <FiX className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">{signatureFields.length} signature field(s) added</p>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setLeaseStep(1)}>Back</Button>
                        <Button onClick={() => setLeaseStep(3)} className="flex-1 bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">Continue <FiArrowRight className="w-4 h-4 ml-2" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Step 3: Add Signees */}
                {leaseStep === 3 && (
                  <Card className="border border-border">
                    <CardHeader>
                      <CardTitle className="font-serif">Add Signees</CardTitle>
                      <CardDescription>Add people who need to sign the lease</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex gap-2">
                        <Input placeholder="Email address" type="email" value={newSignee.email} onChange={e => setNewSignee(prev => ({ ...prev, email: e.target.value }))} className="flex-1" />
                        <Input placeholder="Phone number" value={newSignee.phone} onChange={e => setNewSignee(prev => ({ ...prev, phone: e.target.value }))} className="flex-1" />
                        <Button onClick={() => { if (newSignee.email) { setSignees(prev => [...prev, { id: genId(), email: newSignee.email, phone: newSignee.phone, status: 'pending' }]); setNewSignee({ email: '', phone: '' }) } }} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                          <FiPlus className="w-4 h-4" />
                        </Button>
                      </div>
                      {signees.length > 0 && (
                        <div className="space-y-2">
                          {signees.map(s => (
                            <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-[hsl(27,61%,26%)]/10 flex items-center justify-center">
                                  <FiMail className="w-4 h-4 text-[hsl(27,61%,26%)]" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium">{s.email}</p>
                                  {s.phone && <p className="text-xs text-muted-foreground">{s.phone}</p>}
                                </div>
                              </div>
                              <button onClick={() => setSignees(prev => prev.filter(x => x.id !== s.id))} className="text-muted-foreground hover:text-red-500">
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {signees.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No signees added yet</p>}
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setLeaseStep(2)}>Back</Button>
                        <Button onClick={() => setLeaseStep(4)} disabled={signees.length === 0} className="flex-1 bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">Review <FiArrowRight className="w-4 h-4 ml-2" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Step 4: Review & Send */}
                {leaseStep === 4 && (
                  <Card className="border border-border">
                    <CardHeader>
                      <CardTitle className="font-serif">Review & Send</CardTitle>
                      <CardDescription>Review all details before sending</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="rounded-lg bg-secondary/50 p-4 space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Document</span>
                          <span className="font-medium">{leaseFile?.name ?? 'No file'}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Signature Fields</span>
                          <span className="font-medium">{signatureFields.length}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Signees</span>
                          <span className="font-medium">{signees.length}</span>
                        </div>
                        <Separator />
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Signee List</p>
                          {signees.map(s => (
                            <p key={s.id} className="text-sm">{s.email}</p>
                          ))}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setLeaseStep(3)}>Back</Button>
                        <Button onClick={() => setLeaseStep(5)} className="flex-1 bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                          Send for Signing <FiArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Step 5: Signing Status */}
                {leaseStep === 5 && (
                  <Card className="border border-border">
                    <CardHeader>
                      <CardTitle className="font-serif">Signing Status</CardTitle>
                      <CardDescription>Track signing progress</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-3">
                        {signees.map(s => (
                          <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${s.status === 'signed' ? 'bg-green-100' : 'bg-amber-100'}`}>
                                {s.status === 'signed' ? <FiCheckCircle className="w-4 h-4 text-green-600" /> : <FiClock className="w-4 h-4 text-amber-600" />}
                              </div>
                              <div>
                                <p className="text-sm font-medium">{s.email}</p>
                                {s.phone && <p className="text-xs text-muted-foreground">{s.phone}</p>}
                              </div>
                            </div>
                            <Badge variant="outline" className={`text-xs ${getStatusColor(s.status)}`}>{s.status}</Badge>
                          </div>
                        ))}
                      </div>
                      <Button variant="outline" onClick={() => { setLeaseStep(1); setLeaseFile(null); setLeaseAnalysis(null); setSignatureFields([]); setSignees([]) }} className="w-full">
                        Start New Lease
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* ══════════════════════ WALLET & PAYMENTS ══════════════════════ */}
            {activeSection === 'wallet' && (
              <div className="space-y-6 max-w-7xl mx-auto">
                {/* Wallet Balance */}
                <Card className="border border-border bg-gradient-to-br from-[hsl(27,61%,26%)] to-[hsl(27,61%,20%)] text-[hsl(35,29%,98%)]">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm opacity-80">Total Wallet Balance</p>
                        <p className="text-3xl font-bold font-serif mt-1">{formatCurrency(walletBalance)}</p>
                        <p className="text-sm opacity-70 mt-1">{formatCurrency(pendingAmount)} pending</p>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={handlePaymentInsights} disabled={insightsLoading} variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-0">
                          {insightsLoading ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <FiTrendingUp className="w-4 h-4 mr-2" />}
                          View Insights
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {insightsError && (
                  <Card className="border border-red-300 bg-red-50">
                    <CardContent className="p-4 flex items-center gap-2 text-red-600">
                      <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                      <p className="text-sm">{insightsError}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Payment Insights */}
                {showInsights && paymentInsights && (
                  <div className="space-y-4">
                    {/* Summary Metrics */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card className="border border-border">
                        <CardContent className="p-4">
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Collected</p>
                          <p className="text-xl font-bold font-serif mt-1">{formatCurrency(paymentInsights.total_collected)}</p>
                        </CardContent>
                      </Card>
                      <Card className="border border-border">
                        <CardContent className="p-4">
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Outstanding</p>
                          <p className="text-xl font-bold font-serif mt-1 text-red-600">{formatCurrency(paymentInsights.total_outstanding)}</p>
                        </CardContent>
                      </Card>
                      <Card className="border border-border">
                        <CardContent className="p-4">
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Collection Rate</p>
                          <p className="text-xl font-bold font-serif mt-1">{paymentInsights.collection_rate}%</p>
                        </CardContent>
                      </Card>
                      <Card className="border border-border">
                        <CardContent className="p-4">
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">On-Time Rate</p>
                          <p className="text-xl font-bold font-serif mt-1">{paymentInsights.on_time_rate}%</p>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Health Score & Late Info */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <Card className="border border-border">
                        <CardContent className="p-5 flex flex-col items-center relative">
                          <CircularGauge value={paymentInsights.health_score} size={140} label="Collection Health" />
                          <Badge variant="outline" className={`mt-2 ${getStatusColor(paymentInsights.health_status)}`}>{paymentInsights.health_status}</Badge>
                          <div className="flex justify-between w-full mt-4">
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Avg Days Late</p>
                              <p className="text-lg font-bold font-serif">{paymentInsights.average_days_late}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Total Tenants</p>
                              <p className="text-lg font-bold font-serif">{paymentInsights.total_tenants}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Late Payers */}
                      <Card className="border border-border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-serif flex items-center justify-between">
                            Late Payers
                            {insightsPdfUrl && (
                              <a href={insightsPdfUrl} target="_blank" rel="noopener noreferrer">
                                <Button variant="outline" size="sm"><FiDownload className="w-3 h-3 mr-1" /> Statement</Button>
                              </a>
                            )}
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {paymentInsights.late_payers.length > 0 ? (
                            <div className="space-y-2">
                              {paymentInsights.late_payers.map((lp, i) => (
                                <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-secondary/50 text-sm">
                                  <div>
                                    <p className="font-medium">{lp?.tenant_name ?? 'Unknown'}</p>
                                    <p className="text-xs text-muted-foreground">{lp?.times_late ?? 0}x late, avg {lp?.average_days_late ?? 0} days</p>
                                  </div>
                                  <span className="text-sm font-semibold text-red-600">{formatCurrency(lp?.outstanding_amount ?? 0)}</span>
                                </div>
                              ))}
                            </div>
                          ) : <p className="text-sm text-green-600 flex items-center gap-1"><FiCheckCircle className="w-3.5 h-3.5" /> No late payers</p>}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Monthly Summary */}
                    {paymentInsights.monthly_summary.length > 0 && (
                      <Card className="border border-border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm font-serif">Monthly Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {paymentInsights.monthly_summary.map((ms, i) => (
                              <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-secondary/50">
                                <span className="text-sm font-medium">{ms?.month ?? '-'}</span>
                                <div className="flex items-center gap-4 text-sm">
                                  <span className="text-green-600">{formatCurrency(ms?.collected ?? 0)} collected</span>
                                  <span className="text-muted-foreground">of {formatCurrency(ms?.expected ?? 0)}</span>
                                  <Badge variant="outline" className="text-xs">{ms?.collection_rate ?? 0}%</Badge>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Patterns & Recommendations */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {paymentInsights.patterns.length > 0 && (
                        <Card className="border border-border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-serif">Patterns Identified</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-1.5">
                              {paymentInsights.patterns.map((p, i) => (
                                <li key={i} className="text-sm flex items-start gap-2">
                                  <FiTrendingUp className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[hsl(43,75%,38%)]" />
                                  <span>{p}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      )}
                      {paymentInsights.recommendations.length > 0 && (
                        <Card className="border border-border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-serif">Recommendations</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-1.5">
                              {paymentInsights.recommendations.map((r, i) => (
                                <li key={i} className="text-sm flex items-start gap-2">
                                  <FiStar className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-[hsl(27,61%,26%)]" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                )}

                {/* Filters & Actions */}
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div className="flex gap-1">
                    {['all', 'paid', 'pending', 'overdue', 'partial'].map(f => (
                      <button key={f} onClick={() => setPaymentStatusFilter(f)} className={`text-xs px-2.5 py-1 rounded-full capitalize transition-colors ${paymentStatusFilter === f ? 'bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}>{f}</button>
                    ))}
                  </div>
                  <Button onClick={() => setShowAddPayment(true)} size="sm" className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                    <FiPlus className="w-3.5 h-3.5 mr-1" /> Record Payment
                  </Button>
                </div>

                {/* Payments Table */}
                <Card className="border border-border">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-border bg-secondary/30">
                            <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Date</th>
                            <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Tenant</th>
                            <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Property</th>
                            <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Amount</th>
                            <th className="text-center text-xs font-medium text-muted-foreground uppercase tracking-wider p-3">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredPayments.map(pay => (
                            <tr key={pay.id} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                              <td className="p-3 text-sm">{pay.date}</td>
                              <td className="p-3 text-sm font-medium">{pay.tenantName}</td>
                              <td className="p-3 text-sm text-muted-foreground">{pay.property}</td>
                              <td className="p-3 text-sm font-semibold text-right">{formatCurrency(pay.amount)}</td>
                              <td className="p-3 text-center">
                                <Badge variant="outline" className={`text-xs ${getStatusColor(pay.status)}`}>{pay.status}</Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {filteredPayments.length === 0 && (
                      <div className="p-8 text-center">
                        <p className="text-sm text-muted-foreground">No payments found</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Add Payment Dialog */}
                <Dialog open={showAddPayment} onOpenChange={setShowAddPayment}>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="font-serif">Record Payment</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Tenant Name</Label>
                        <Input value={newPayment.tenantName} onChange={e => setNewPayment(prev => ({ ...prev, tenantName: e.target.value }))} placeholder="Tenant name" />
                      </div>
                      <div>
                        <Label>Property</Label>
                        <Input value={newPayment.property} onChange={e => setNewPayment(prev => ({ ...prev, property: e.target.value }))} placeholder="Property name" />
                      </div>
                      <div>
                        <Label>Amount</Label>
                        <Input type="number" value={newPayment.amount} onChange={e => setNewPayment(prev => ({ ...prev, amount: e.target.value }))} placeholder="Amount" />
                      </div>
                      <div>
                        <Label>Date</Label>
                        <Input type="date" value={newPayment.date} onChange={e => setNewPayment(prev => ({ ...prev, date: e.target.value }))} />
                      </div>
                      <div>
                        <Label>Status</Label>
                        <Select value={newPayment.status} onValueChange={v => setNewPayment(prev => ({ ...prev, status: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                            <SelectItem value="partial">Partial</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button onClick={handleAddPayment} disabled={!newPayment.tenantName || !newPayment.amount} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">Record Payment</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {/* ══════════════════════ INSURANCE ══════════════════════ */}
            {activeSection === 'insurance' && (
              <div className="space-y-6 max-w-3xl mx-auto">
                <Card className="border border-border overflow-hidden">
                  <div className="bg-gradient-to-br from-[hsl(27,61%,26%)] to-[hsl(27,61%,20%)] p-6 text-[hsl(35,29%,98%)]">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                        <FiShield className="w-6 h-6" />
                      </div>
                      <div>
                        <h3 className="font-serif text-xl font-bold">OTO~Let Rental Insurance</h3>
                        <p className="text-sm opacity-80">Comprehensive protection for your properties</p>
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-6 space-y-6">
                    {/* Status */}
                    <div className="flex items-center justify-between p-4 rounded-xl bg-secondary/50">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${insuranceActive ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
                        <span className="text-sm font-medium">{insuranceActive ? 'Insurance Active' : 'Insurance Inactive'}</span>
                      </div>
                      <Badge variant="outline" className={insuranceActive ? 'bg-green-100 text-green-800 border-green-200' : 'bg-gray-100 text-gray-600 border-gray-200'}>
                        {insuranceActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    {/* Cost */}
                    <div className="text-center p-4 rounded-xl bg-[hsl(43,75%,38%)]/10 border border-[hsl(43,75%,38%)]/20">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Monthly Premium</p>
                      <p className="text-3xl font-bold font-serif text-[hsl(27,61%,26%)] mt-1">R 499</p>
                      <p className="text-xs text-muted-foreground mt-1">per property / month</p>
                    </div>

                    {/* Coverage Features */}
                    <div>
                      <h4 className="font-serif font-semibold text-sm mb-3">Coverage Includes</h4>
                      <div className="space-y-2">
                        {[
                          'Rental income protection up to 6 months',
                          'Property damage coverage up to R500,000',
                          'Legal expenses for tenant disputes',
                          'Emergency maintenance coverage',
                          'Vacancy loss protection (90 days)',
                          'Tenant default insurance',
                        ].map((feature, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <FiCheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                            <span>{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    {/* Toggle */}
                    <div className="space-y-3">
                      {!insuranceActive ? (
                        <>
                          {!insuranceConfirm ? (
                            <Button onClick={() => setInsuranceConfirm(true)} className="w-full bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">
                              <FiShield className="w-4 h-4 mr-2" /> Opt-In to Insurance
                            </Button>
                          ) : (
                            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                              <p className="text-sm font-medium">Confirm Insurance Activation</p>
                              <p className="text-xs text-muted-foreground">By opting in, you agree to a monthly premium of R 499 per property. Coverage begins immediately.</p>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => setInsuranceConfirm(false)}>Cancel</Button>
                                <Button size="sm" onClick={() => { setInsuranceActive(true); setInsuranceConfirm(false) }} className="bg-[hsl(27,61%,26%)] text-[hsl(35,29%,98%)]">Confirm Activation</Button>
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-3">
                          <div className="p-4 rounded-xl bg-green-50 border border-green-200">
                            <p className="text-sm font-medium text-green-800 flex items-center gap-2"><FiCheckCircle className="w-4 h-4" /> Your insurance is active and covering all properties</p>
                          </div>
                          <Button variant="outline" size="sm" onClick={() => setInsuranceActive(false)} className="text-red-600 border-red-200 hover:bg-red-50">
                            Cancel Insurance
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Claims History */}
                    <div>
                      <h4 className="font-serif font-semibold text-sm mb-3">Claims History</h4>
                      <Card className="border border-dashed border-border">
                        <CardContent className="p-6 text-center">
                          <FiFileText className="w-8 h-8 mx-auto text-muted-foreground/30 mb-2" />
                          <p className="text-sm text-muted-foreground">No claims filed yet</p>
                        </CardContent>
                      </Card>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}