CREATE TABLE diario (
  usuario TEXT NOT NULL,
  dia TEXT NOT NULL,
  dados TEXT NOT NULL,
  revisao INTEGER NOT NULL,
  PRIMARY KEY (usuario, dia)
);
