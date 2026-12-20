CREATE TABLE "stories" (
    "id" TEXT PRIMARY KEY,
    "displayOrder" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL CHECK ("latitude" BETWEEN -90 AND 90),
    "longitude" DOUBLE PRECISION NOT NULL CHECK ("longitude" BETWEEN -180 AND 180),
    "radius" INTEGER NOT NULL CHECK ("radius" > 0),
    "photoDescription" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "curiosity" TEXT NOT NULL,
    "transcript" TEXT NOT NULL
);
CREATE UNIQUE INDEX "stories_displayOrder_key" ON "stories"("displayOrder");
