import {
  getCollectionItems,
  COLLECTIONS,
  WEBFLOW_API_TOKEN,
  Property,
  Location,
  Room,
  Occupant,
} from "@/lib/webflow";
import {
  MOCK_PROPERTIES,
  MOCK_LOCATIONS,
  MOCK_ROOMS,
  MOCK_OCCUPANTS,
} from "@/lib/mock-data";
import { isPropertyActive } from "@/lib/property-utils";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BookTourFlow } from "./BookTourFlow";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const properties = WEBFLOW_API_TOKEN
    ? await getCollectionItems<Property>(COLLECTIONS.PROPERTIES)
    : MOCK_PROPERTIES;
  const property = properties.find((p) => p.fieldData.slug === slug);
  const name = property?.fieldData.name?.split(",")[0] || "Property";

  return {
    title: `Book a Tour — ${name} | Flent`,
    description: `Schedule a visit to ${name}. Pick a date and time that works for you.`,
  };
}

export default async function BookTourPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let properties: Property[];
  let locations: Location[];
  let rooms: Room[];
  let occupants: Occupant[];

  if (WEBFLOW_API_TOKEN) {
    [properties, locations, rooms, occupants] = await Promise.all([
      getCollectionItems<Property>(COLLECTIONS.PROPERTIES),
      getCollectionItems<Location>(COLLECTIONS.LOCATIONS),
      getCollectionItems<Room>(COLLECTIONS.ROOMS),
      getCollectionItems<Occupant>(COLLECTIONS.OCCUPANTS),
    ]);
  } else {
    properties = MOCK_PROPERTIES;
    locations = MOCK_LOCATIONS;
    rooms = MOCK_ROOMS;
    occupants = MOCK_OCCUPANTS;
  }

  const property = properties.find(
    (p) => p.fieldData.slug === slug && isPropertyActive(p)
  );

  if (!property) {
    notFound();
  }

  const location = locations.find(
    (l) => l.id === property.fieldData.location
  );
  const locationName = location?.fieldData.name;

  // Get rooms for this property
  const propertyRoomIds = property.fieldData.rooms || [];
  const propertyRooms = rooms.filter((r) => propertyRoomIds.includes(r.id));

  // Get nearby properties for "similar homes" step
  const similarProperties = properties.filter(
    (p) =>
      isPropertyActive(p) &&
      p.id !== property.id &&
      p.fieldData.location === property.fieldData.location &&
      p.fieldData.available
  );

  return (
    <main className="min-h-screen bg-bg-white">
      <BookTourFlow
        property={property}
        locationName={locationName}
        rooms={propertyRooms}
        similarProperties={similarProperties}
        locations={locations}
        allRooms={rooms}
        occupants={occupants}
        slug={slug}
      />
    </main>
  );
}
