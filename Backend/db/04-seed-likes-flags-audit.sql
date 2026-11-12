USE review_kantin;
GO

-- LIKES (6 baris)
IF NOT EXISTS (SELECT 1 FROM dbo.LIKES)
BEGIN
    INSERT INTO dbo.LIKES (review_id, user_id) VALUES
        (3, 13), (3, 14), (4, 13), (5, 12), (6, 12), (7, 12);

    -- Samakan like_count di REVIEWS dengan jumlah like sebenarnya
    UPDATE r
    SET like_count = (SELECT COUNT(*) FROM dbo.LIKES l WHERE l.review_id = r.id)
    FROM dbo.REVIEWS r;
END
GO

-- FLAGS (5 baris)
IF NOT EXISTS (SELECT 1 FROM dbo.FLAGS)
BEGIN
    INSERT INTO dbo.FLAGS (review_id, reported_by, reason, status) VALUES
        (3,  13, N'Komentar tidak relevan', 'pending'),
        (5,  12, N'Terindikasi spam',       'pending'),
        (6,  15, N'Bahasa tidak pantas',    'resolved'),
        (9,  14, N'Ulasan palsu',           'dismissed'),
        (12, 13, N'Iklan terselubung',      'pending');
END
GO

-- AUDIT_LOGS (6 baris)
IF NOT EXISTS (SELECT 1 FROM dbo.AUDIT_LOGS)
BEGIN
    INSERT INTO dbo.AUDIT_LOGS (user_id, action, target_table, target_id, metadata) VALUES
        (1,  'CREATE', 'STALLS',     1, N'seed data'),
        (1,  'UPDATE', 'STALLS',     2, N'seed data'),
        (2,  'CREATE', 'MENU_ITEMS', 1, N'seed data'),
        (12, 'CREATE', 'REVIEWS',    3, N'seed data'),
        (13, 'CREATE', 'LIKES',      1, N'seed data'),
        (1,  'UPDATE', 'FLAGS',      3, N'seed data');
END
GO

SELECT 'LIKES' AS tabel, COUNT(*) AS jumlah FROM dbo.LIKES
UNION ALL SELECT 'FLAGS', COUNT(*) FROM dbo.FLAGS
UNION ALL SELECT 'AUDIT_LOGS', COUNT(*) FROM dbo.AUDIT_LOGS;