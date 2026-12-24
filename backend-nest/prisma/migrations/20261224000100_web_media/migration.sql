ALTER TABLE "stories" ADD COLUMN "audioSeconds" INTEGER, ADD COLUMN "photoCredit" TEXT;
ALTER TABLE "stories" ADD CONSTRAINT "valid_audio_duration" CHECK ("audioSeconds" IS NULL OR "audioSeconds" > 0);
UPDATE "stories" AS s SET "audioSeconds"=v.seconds,
 "photoCredit"=CASE WHEN s.id IN ('ponte','arquipelago') THEN 'Imagem ilustrativa recriada com IA a partir de foto da Pulsar.'
 ELSE 'Imagem aprimorada com IA a partir da foto do inventário turístico.' END
FROM (VALUES
 ('morro', 69),
 ('ponte', 71),
 ('matriz', 71),
 ('captacao-eixo-norte', 63),
 ('arquipelago', 63),
 ('nova-geracao', 63),
 ('padre-cicero', 69),
 ('ilha-assuncao', 63),
 ('morro-sao-jose', 63),
 ('maria-helloa', 63),
 ('ilha-do-sol', 63),
 ('espaco-gaviao', 63),
 ('balneario-dg', 63)) AS v(id,seconds)
WHERE s.id=v.id;
