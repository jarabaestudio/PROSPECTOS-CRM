-- Tabla: businesses (Prospectos)
CREATE TABLE businesses (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  business_name TEXT NOT NULL,
  phone         TEXT,
  category      TEXT,
  address       TEXT,
  website       TEXT,
  website_type  TEXT,
  rating        NUMERIC(3,1) DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  claimed       BOOLEAN DEFAULT FALSE,
  comments_text TEXT,
  maps_url      TEXT,
  schedule      TEXT,
  score         INTEGER DEFAULT 0,
  tier          TEXT DEFAULT 'Tier C',
  eligible      BOOLEAN DEFAULT TRUE,
  in_pipeline   BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla: interactions (Seguimiento)
CREATE TABLE interactions (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id      UUID REFERENCES businesses(id) ON DELETE CASCADE,
  interaction_type TEXT NOT NULL, -- 'call', 'whatsapp', 'email', 'meeting'
  notes            TEXT,
  outcome          TEXT, -- 'interesado', 'no_interesado', 'pendiente', 'propuesta_enviada'
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla: proposals (Propuestas)
CREATE TABLE proposals (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id   UUID REFERENCES businesses(id) ON DELETE CASCADE,
  package_tier  TEXT NOT NULL, -- 'web_starter', 'esencial', 'corporativo', 'business_pro', 'elite', 'medico_360'
  setup_price   NUMERIC(10,2),
  monthly_price NUMERIC(10,2),
  ai_content    TEXT, -- texto generado por IA
  status        TEXT DEFAULT 'draft', -- draft / sent / accepted / rejected
  sent_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla: app_config (Configuración)
CREATE TABLE app_config (
  key   TEXT PRIMARY KEY,
  value JSONB
);

-- Insertar configuración inicial:
INSERT INTO app_config (key, value) VALUES
  ('packages', '{"web_starter": {"name": "Web Starter", "setup": 250, "monthly": 80}}'),
  ('ai_webhook', '{"url": "", "api_key": ""}');

-- Índices de Rendimiento
CREATE INDEX idx_businesses_score    ON businesses(score DESC);
CREATE INDEX idx_businesses_tier     ON businesses(tier);
CREATE INDEX idx_businesses_category ON businesses(category);
CREATE INDEX idx_businesses_eligible ON businesses(eligible);
CREATE INDEX idx_interactions_biz    ON interactions(business_id);

-- Row Level Security (RLS)
ALTER TABLE businesses   ENABLE ROW LEVEL SECURITY;
ALTER TABLE interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals    ENABLE ROW LEVEL SECURITY;

-- Política permisiva para desarrollo (ajustar en producción):
CREATE POLICY "allow_all" ON businesses   FOR ALL USING (true);
CREATE POLICY "allow_all" ON interactions FOR ALL USING (true);
CREATE POLICY "allow_all" ON proposals    FOR ALL USING (true);
