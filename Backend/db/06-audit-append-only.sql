USE review_kantin;
GO

-- ============================================================================
-- TUGAS 5: Proteksi Append-Only pada tabel dbo.AUDIT_LOGS
-- 1) Trigger INSTEAD OF UPDATE, DELETE untuk menolak modifikasi/penghapusan
--    di level database (berlaku untuk semua user, termasuk dbo/admin DB).
-- 2) Pembatasan hak akses user aplikasi (praktikum_user):
--    hanya boleh INSERT dan SELECT pada dbo.AUDIT_LOGS.
-- 3) Index bantu untuk pagination & filter audit log.
-- ============================================================================

CREATE OR ALTER TRIGGER dbo.TR_AUDIT_LOGS_AppendOnly
ON dbo.AUDIT_LOGS
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 50010, 'AUDIT_LOGS bersifat append-only.', 1;
END;
GO

-- Batasi hak akses user aplikasi pada AUDIT_LOGS agar hanya INSERT dan SELECT
IF EXISTS (SELECT 1 FROM sys.database_principals WHERE name = 'praktikum_user')
BEGIN
    GRANT SELECT, INSERT ON dbo.AUDIT_LOGS TO praktikum_user;
    DENY UPDATE, DELETE ON dbo.AUDIT_LOGS TO praktikum_user;
END
GO

-- Index bantu untuk urutan default (created_at DESC, id DESC) dan filter umum
IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_AUDIT_LOGS_created_at_id'
      AND object_id = OBJECT_ID('dbo.AUDIT_LOGS')
)
BEGIN
    CREATE INDEX IX_AUDIT_LOGS_created_at_id
        ON dbo.AUDIT_LOGS (created_at DESC, id DESC);
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes
    WHERE name = 'IX_AUDIT_LOGS_user_target'
      AND object_id = OBJECT_ID('dbo.AUDIT_LOGS')
)
BEGIN
    CREATE INDEX IX_AUDIT_LOGS_user_target
        ON dbo.AUDIT_LOGS (user_id, target_table, target_id);
END
GO

PRINT 'Proteksi append-only pada dbo.AUDIT_LOGS berhasil diterapkan.';
GO
