-- db/05-seed-password-hashes.sql
-- ============================================================
-- 05-seed-password-hashes.sql
-- Mengganti password_hash placeholder (hash_admin, dst.) di 03-seed.sql
-- dengan hash bcrypt (cost 10) dari password uji: rahasia123
-- Jalankan SEKALI setelah 03-seed.sql.
--   sqlcmd -S localhost -E -C -i db/05-seed-password-hashes.sql
-- ============================================================
USE review_kantin;
GO

UPDATE dbo.USERS SET password_hash = N'$2b$10$PEEQT9gJhzEzDMb6.BVjCeqhxEjGctY2KAHsUoMCpkvpzWfA.ANmK' WHERE email = N'admin@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$JiQSTCY2rEFqrwA4x9bs3OzkxlxrJ6ty5QtLRgQnGvDg.zTh2bB4m' WHERE email = N'andre@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$tPSyOrrtS2.JSk4eJR9mvO6PThe2xLxepOMdpiCssH2G6i8yci49O' WHERE email = N'bagas@student.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$qyATjo9R3F8PvJkiyILOOeavrRwf4onM.ZHI6jkJw7KWTqjyCWaTK' WHERE email = N'bayu@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$eXYohxC/GJBlNLsT4HCtjOUtvgl9z4cSzyDxISodAGzZ6cjeTC8q.' WHERE email = N'caknur@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$ivYjAMUPxOGcIlqGf0LT9.I48E/acN2MYs.PXzqm3fIKFBxmqgLsS' WHERE email = N'dewi@student.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$FPqxFsilWRMcN1yBxiWhJOt3ZwMvrL4KjvTXIttl2TfsCqPsuobcC' WHERE email = N'hasan@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$WRSpOTrMgRSPCE6lOAJ0ceeAnEPuGZeDP4fTIFOhgeY9DbFN0AIoq' WHERE email = N'inah@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$svGApd7n.SVNkHlno8YsQuNUXnL/VOFKOK6kU318cLXtMvjKILbw.' WHERE email = N'makmur@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$QcU5XzMoY/yT9kBz5zACIOo.U1HZiZdSQJ0HuZVk.Cl07tdoKycj2' WHERE email = N'sari@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$SA8cWBdbQ/2TeoyUO7CBlO1XDng..L57sIKOB1m6XjF8xa4sRRR/e' WHERE email = N'sinta@student.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$CEpDlttdf9Yh/rCpzZonFezoVXurXzlwiXVkp8MH5PKSKQq2fEw32' WHERE email = N'slamet@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$CfWKQNmeYJMd18NFtZA99.zWFUsNspgsHYehlQt8YIPy8A8KKqr5K' WHERE email = N'tini@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$2LY4TBAspwaAdArl/llbG.xmnjq4QgbpP6pMPSNMREhRuz2tWuSfa' WHERE email = N'wati@kantin.test';
UPDATE dbo.USERS SET password_hash = N'$2b$10$B2nB5xoPZRb63n6dqXpjUeVVoU.yMpwSgycmj6E6gGoDVLsuIljEu' WHERE email = N'yoga@student.test';
GO

-- Verifikasi: semua password_hash harus berawalan $2
SELECT id, email, role, LEFT(password_hash, 7) AS hash_prefix FROM dbo.USERS ORDER BY id;
GO