CREATE TABLE resize_demo (path VARCHAR(768) PRIMARY KEY, value INT);
INSERT INTO resize_demo VALUES
  ('my/really/super/duper/long/name/foo/bar/baz_0001', 10),
  ('my/really/super/duper/long/name/foo/bar/baz_0002', 20);
CREATE PROCEDURE resize_results()
  SELECT path, value FROM resize_demo ORDER BY path;
