"use client"

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

type Locale = 'en' | 'es' | 'de' | 'fr' | 'ja' | 'zh'

type Translations = {
  [key: string]: string
}

const translations: Record<Locale, Translations> = {
  en: {
    'nav.dashboard': 'Dashboard',
    'nav.models': 'Models',
    'nav.health': 'Health',
    'nav.llm': 'LLM',
    'nav.settings': 'Settings',
    'nav.logout': 'Logout',
    'nav.identity': 'Identity',
    'dashboard.overview': 'Overview',
    'dashboard.performance': 'Performance',
    'dashboard.quality': 'Quality',
    'dashboard.inference': 'Inference',
    'dashboard.analytics': 'Analytics',
    'dashboard.governance': 'Governance',
    'metrics.mirrorDifferential': 'Mirror Differential',
    'metrics.predictionReflection': 'Prediction Reflection',
    'metrics.accuracy': 'Accuracy',
    'metrics.precision': 'Precision',
    'metrics.recall': 'Recall',
    'metrics.f1': 'F1 Score',
    'health.healthy': 'Healthy',
    'health.unhealthy': 'Unhealthy',
    'health.modelLoaded': 'Model Loaded',
    'health.dbConnected': 'DB Connected',
    'health.cacheConnected': 'Cache Connected',
    'health.uptime': 'Uptime',
    'errors.fetchFailed': 'Failed to fetch data',
    'errors.networkError': 'Network error',
    'common.loading': 'Loading...',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.confirm': 'Confirm',
    'common.delete': 'Delete',
    'common.export': 'Export',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.noData': 'No data available',
    'timeRange.1h': 'Last 1 hour',
    'timeRange.24h': 'Last 24 hours',
    'timeRange.7d': 'Last 7 days',
    'timeRange.30d': 'Last 30 days',
    'timeRange.90d': 'Last 90 days',
  },
  es: {
    'nav.dashboard': 'Panel',
    'nav.models': 'Modelos',
    'nav.health': 'Salud',
    'nav.llm': 'LLM',
    'nav.settings': 'Configuración',
    'nav.logout': 'Cerrar sesión',
    'nav.identity': 'Identidad',
    'dashboard.overview': 'Resumen',
    'dashboard.performance': 'Rendimiento',
    'dashboard.quality': 'Calidad',
    'dashboard.inference': 'Inferencia',
    'dashboard.analytics': 'Análisis',
    'dashboard.governance': 'Gobernanza',
    'metrics.mirrorDifferential': 'Diferencial de Espejo',
    'metrics.predictionReflection': 'Reflejo de Predicción',
    'metrics.accuracy': 'Precisión',
    'metrics.precision': 'Exactitud',
    'metrics.recall': 'Recuperación',
    'metrics.f1': 'Puntuación F1',
    'health.healthy': 'Saludable',
    'health.unhealthy': 'No saludable',
    'health.modelLoaded': 'Modelo Cargado',
    'health.dbConnected': 'DB Conectada',
    'health.cacheConnected': 'Caché Conectado',
    'health.uptime': 'Tiempo activo',
    'errors.fetchFailed': 'Error al obtener datos',
    'errors.networkError': 'Error de red',
    'common.loading': 'Cargando...',
    'common.save': 'Guardar',
    'common.cancel': 'Cancelar',
    'common.confirm': 'Confirmar',
    'common.delete': 'Eliminar',
    'common.export': 'Exportar',
    'common.search': 'Buscar',
    'common.filter': 'Filtrar',
    'common.noData': 'Sin datos disponibles',
    'timeRange.1h': 'Última hora',
    'timeRange.24h': 'Últimas 24 horas',
    'timeRange.7d': 'Últimos 7 días',
    'timeRange.30d': 'Últimos 30 días',
    'timeRange.90d': 'Últimos 90 días',
  },
  de: {
    'nav.dashboard': 'Dashboard',
    'nav.models': 'Modelle',
    'nav.health': 'Gesundheit',
    'nav.llm': 'LLM',
    'nav.settings': 'Einstellungen',
    'nav.logout': 'Abmelden',
    'nav.identity': 'Identität',
    'dashboard.overview': 'Übersicht',
    'dashboard.performance': 'Leistung',
    'dashboard.quality': 'Qualität',
    'dashboard.inference': 'Inferenz',
    'dashboard.analytics': 'Analytik',
    'dashboard.governance': 'Governance',
    'metrics.mirrorDifferential': 'Spiegeldifferenzial',
    'metrics.predictionReflection': 'Vorhersagereflexion',
    'metrics.accuracy': 'Genauigkeit',
    'metrics.precision': 'Präzision',
    'metrics.recall': 'Rückruf',
    'metrics.f1': 'F1-Punktzahl',
    'health.healthy': 'Gesund',
    'health.unhealthy': 'Ungesund',
    'health.modelLoaded': 'Modell geladen',
    'health.dbConnected': 'DB verbunden',
    'health.cacheConnected': 'Cache verbunden',
    'health.uptime': 'Betriebszeit',
    'errors.fetchFailed': 'Datenabruf fehlgeschlagen',
    'errors.networkError': 'Netzwerkfehler',
    'common.loading': 'Laden...',
    'common.save': 'Speichern',
    'common.cancel': 'Abbrechen',
    'common.confirm': 'Bestätigen',
    'common.delete': 'Löschen',
    'common.export': 'Exportieren',
    'common.search': 'Suchen',
    'common.filter': 'Filtern',
    'common.noData': 'Keine Daten verfügbar',
    'timeRange.1h': 'Letzte Stunde',
    'timeRange.24h': 'Letzte 24 Stunden',
    'timeRange.7d': 'Letzte 7 Tage',
    'timeRange.30d': 'Letzte 30 Tage',
    'timeRange.90d': 'Letzte 90 Tage',
  },
  fr: {
    'nav.dashboard': 'Tableau de bord',
    'nav.models': 'Modèles',
    'nav.health': 'Santé',
    'nav.llm': 'LLM',
    'nav.settings': 'Paramètres',
    'nav.logout': 'Déconnexion',
    'nav.identity': 'Identité',
    'dashboard.overview': 'Aperçu',
    'dashboard.performance': 'Performance',
    'dashboard.quality': 'Qualité',
    'dashboard.inference': 'Inférence',
    'dashboard.analytics': 'Analytique',
    'dashboard.governance': 'Gouvernance',
    'metrics.mirrorDifferential': 'Différentiel de miroir',
    'metrics.predictionReflection': 'Réflexion de prédiction',
    'metrics.accuracy': 'Précision',
    'metrics.precision': 'Rappel',
    'metrics.recall': 'Rappel',
    'metrics.f1': 'Score F1',
    'health.healthy': 'Sain',
    'health.unhealthy': 'Non sain',
    'health.modelLoaded': 'Modèle chargé',
    'health.dbConnected': 'DB CONNECTÉE',
    'health.cacheConnected': 'Cache connecté',
    'health.uptime': 'Temps de fonctionnement',
    'errors.fetchFailed': 'Échec de la récupération des données',
    'errors.networkError': 'Erreur réseau',
    'common.loading': 'Chargement...',
    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.confirm': 'Confirmer',
    'common.delete': 'Supprimer',
    'common.export': 'Exporter',
    'common.search': 'Rechercher',
    'common.filter': 'Filtrer',
    'common.noData': 'Aucune donnée disponible',
    'timeRange.1h': 'Dernière heure',
    'timeRange.24h': 'Dernières 24 heures',
    'timeRange.7d': '7 derniers jours',
    'timeRange.30d': '30 derniers jours',
    'timeRange.90d': '90 derniers jours',
  },
  ja: {
    'nav.dashboard': 'ダッシュボード',
    'nav.models': 'モデル',
    'nav.health': 'ヘルス',
    'nav.llm': 'LLM',
    'nav.settings': '設定',
    'nav.logout': 'ログアウト',
    'nav.identity': 'アイデンティティ',
    'dashboard.overview': '概要',
    'dashboard.performance': 'パフォーマンス',
    'dashboard.quality': '品質',
    'dashboard.inference': '推論',
    'dashboard.analytics': '分析',
    'dashboard.governance': 'ガバナンス',
    'metrics.mirrorDifferential': 'ミラー微分',
    'metrics.predictionReflection': '予測反射',
    'metrics.accuracy': '精度',
    'metrics.precision': '適合率',
    'metrics.recall': '再現率',
    'metrics.f1': 'F1スコア',
    'health.healthy': '正常',
    'health.unhealthy': '異常',
    'health.modelLoaded': 'モデル負荷',
    'health.dbConnected': 'DB接続済',
    'health.cacheConnected': 'キャッシュ接続済',
    'health.uptime': 'アップタイム',
    'errors.fetchFailed': 'データの取得に失敗しました',
    'errors.networkError': 'ネットワークエラー',
    'common.loading': '読み込み中...',
    'common.save': '保存',
    'common.cancel': 'キャンセル',
    'common.confirm': '確認',
    'common.delete': '削除',
    'common.export': 'エクスポート',
    'common.search': '検索',
    'common.filter': 'フィルター',
    'common.noData': 'データなし',
    'timeRange.1h': '過去1時間',
    'timeRange.24h': '過去24時間',
    'timeRange.7d': '過去7日間',
    'timeRange.30d': '過去30日間',
    'timeRange.90d': '過去90日間',
  },
  zh: {
    'nav.dashboard': '仪表板',
    'nav.models': '模型',
    'nav.health': '健康',
    'nav.llm': 'LLM',
    'nav.settings': '设置',
    'nav.logout': '退出',
    'nav.identity': '身份',
    'dashboard.overview': '概览',
    'dashboard.performance': '性能',
    'dashboard.quality': '质量',
    'dashboard.inference': '推理',
    'dashboard.analytics': '分析',
    'dashboard.governance': '治理',
    'metrics.mirrorDifferential': '镜像差分',
    'metrics.predictionReflection': '预测反射',
    'metrics.accuracy': '准确率',
    'metrics.precision': '精确率',
    'metrics.recall': '召回率',
    'metrics.f1': 'F1分数',
    'health.healthy': '健康',
    'health.unhealthy': '不健康',
    'health.modelLoaded': '模型已加载',
    'health.dbConnected': '数据库已连接',
    'health.cacheConnected': '缓存已连接',
    'health.uptime': '运行时间',
    'errors.fetchFailed': '获取数据失败',
    'errors.networkError': '网络错误',
    'common.loading': '加载中...',
    'common.save': '保存',
    'common.cancel': '取消',
    'common.confirm': '确认',
    'common.delete': '删除',
    'common.export': '导出',
    'common.search': '搜索',
    'common.filter': '过滤',
    'common.noData': '暂无数据',
    'timeRange.1h': '过去1小时',
    'timeRange.24h': '过去24小时',
    'timeRange.7d': '过去7天',
    'timeRange.30d': '过去30天',
    'timeRange.90d': '过去90天',
  },
}

interface I18nContextType {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string, params?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextType | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('darpan-locale')
      if (saved && translations[saved as Locale]) {
        return saved as Locale
      }
    }
    return 'en'
  })

  const handleSetLocale = useCallback((newLocale: Locale) => {
    setLocale(newLocale)
    if (typeof window !== 'undefined') {
      localStorage.setItem('darpan-locale', newLocale)
    }
  }, [])

  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    let text = translations[locale]?.[key] || translations.en[key] || key
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
      })
    }
    return text
  }, [locale])

  return (
    <I18nContext.Provider value={{ locale, setLocale: handleSetLocale, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return context
}

export function LanguageSelector() {
  const { locale, setLocale } = useI18n()
  
  const languages: { code: Locale; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' },
    { code: 'de', name: 'Deutsch' },
    { code: 'fr', name: 'Français' },
    { code: 'ja', name: '日本語' },
    { code: 'zh', name: '中文' },
  ]
  
  return (
    <select 
      value={locale} 
      onChange={(e) => setLocale(e.target.value as Locale)}
      className="input"
      style={{ width: 'auto' }}
    >
      {languages.map((l) => (
        <option key={l.code} value={l.code}>{l.name}</option>
      ))}
    </select>
  )
}

export { useI18n as useTranslation }
export type { Locale }