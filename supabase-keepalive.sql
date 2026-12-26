-- Amerikano - Keep-alive tablosu
-- Supabase Dashboard > SQL Editor > New Query icinde BIR KEZ calistirin.
--
-- Neden: keep-alive workflow'u 31 Agustos'tan beri 2 gunde bir aksamadan
-- calisti (60 calisma, aralarindaki en uzun bosluk 2.42 gun) ama proje yine de
-- 20-21 Aralik 2026'da duraklatildi. Workflow yalnizca OKUMA yapiyordu;
-- okuma trafiginin aktiflik olarak sayilmadigi dusunuluyor. Bu tablo, her
-- calismada gercek bir YAZMA yapilabilmesi icin var.
--
-- Guvenlik: seasons tablosuna dokunmaz. Mac verisiyle hicbir iliskisi yoktur,
-- silinse bile uygulama calismaya devam eder (yalnizca keep-alive yazmasi
-- basarisiz olur ve workflow uyarir).

-- 1. Tablo: tek satirlik, her ping'de guncellenir
CREATE TABLE IF NOT EXISTS keepalive (
  id         TEXT PRIMARY KEY,
  last_ping  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source     TEXT
);

-- 2. RLS (Supabase zorunlu kiliyor)
ALTER TABLE keepalive ENABLE ROW LEVEL SECURITY;

-- 3. anon anahtarin okuma/yazma izni. Bu anahtar zaten tarayiciya acik
--    gonderiliyor; tablonun icinde gizli veri yok, sadece zaman damgasi.
CREATE POLICY "Allow public read"   ON keepalive FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON keepalive FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON keepalive FOR UPDATE USING (true) WITH CHECK (true);

-- 4. Baslangic satiri (workflow upsert yaptigi icin sart degil, ama dursun)
INSERT INTO keepalive (id, source) VALUES ('ping', 'setup')
ON CONFLICT (id) DO NOTHING;
