export const CITY_OTHER_OPTION = "Other";

export interface CountryLocationConfig {
  code: string;
  name: string;
  stateLabel: string;
  statePlaceholder: string;
  cityLabel: string;
  cityPlaceholder: string;
  houseLabel: string;
  housePlaceholder: string;
  postalLabel: string;
  postalPlaceholder: string;
  postalKeyboard: "number-pad" | "default";
  postalMaxLength: number;
  postalNumericOnly: boolean;
  postalAutoUppercase?: boolean;
  postalRequired: boolean;
  postalPattern: RegExp;
  postalError: string;
  states: Record<string, readonly string[]>;
}

export const COUNTRY_LOCATIONS: readonly CountryLocationConfig[] = [
  {
    code: "IN",
    name: "India",
    stateLabel: "State",
    statePlaceholder: "Select State",
    cityLabel: "City",
    cityPlaceholder: "Select City",
    houseLabel: "House/Flat no",
    housePlaceholder: "Enter House/Flat no",
    postalLabel: "PINCODE",
    postalPlaceholder: "Enter PINCODE",
    postalKeyboard: "number-pad",
    postalMaxLength: 6,
    postalNumericOnly: true,
    postalRequired: true,
    postalPattern: /^[1-9]\d{5}$/,
    postalError: "Enter a valid 6-digit PINCODE.",
    states: {
      Maharashtra: [
        "Ahilyanagar",
        "Akola",
        "Alibaug",
        "Amravati",
        "Chhatrapati Sambhajinagar",
        "Jalgaon",
        "Kalyan-Dombivli",
        "Kolhapur",
        "Latur",
        "Mumbai",
        "Nagpur",
        "Nanded",
        "Nashik",
        "Navi Mumbai",
        "Pimpri-Chinchwad",
        "Pune",
        "Ratnagiri",
        "Sangli",
        "Satara",
        "Sindhudurg",
        "Solapur",
        "Thane",
        "Wardha",
        "Yavatmal",
      ],
      Karnataka: ["Belagavi", "Bengaluru", "Dharwad", "Hubballi", "Mysuru"],
      Gujarat: ["Ahmedabad", "Rajkot", "Surat", "Vadodara"],
      Goa: ["Mapusa", "Margao", "Panaji", "Vasco da Gama"],
      Delhi: ["Central Delhi", "New Delhi", "North Delhi", "South Delhi"],
      Telangana: ["Hyderabad", "Nizamabad", "Warangal"],
      "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Salem"],
      "Madhya Pradesh": ["Bhopal", "Gwalior", "Indore", "Jabalpur", "Ujjain"],
      Rajasthan: ["Ajmer", "Jaipur", "Jodhpur", "Udaipur"],
      "Uttar Pradesh": ["Agra", "Kanpur", "Lucknow", "Noida", "Varanasi"],
      "West Bengal": ["Durgapur", "Howrah", "Kolkata", "Siliguri"],
      Kerala: ["Kochi", "Kozhikode", "Thiruvananthapuram", "Thrissur"],
      Punjab: ["Amritsar", "Chandigarh", "Jalandhar", "Ludhiana"],
    },
  },
  {
    code: "US",
    name: "United States",
    stateLabel: "State",
    statePlaceholder: "Select State",
    cityLabel: "City",
    cityPlaceholder: "Select City",
    houseLabel: "House / Apt / Street",
    housePlaceholder: "Enter House / Apt / Street",
    postalLabel: "ZIP Code",
    postalPlaceholder: "Enter 5-digit ZIP Code",
    postalKeyboard: "number-pad",
    postalMaxLength: 5,
    postalNumericOnly: true,
    postalRequired: true,
    postalPattern: /^\d{5}$/,
    postalError: "Enter a valid 5-digit ZIP Code.",
    states: {
      California: ["Fremont", "Los Angeles", "San Diego", "San Francisco", "San Jose"],
      Texas: ["Austin", "Dallas", "Houston", "Irving", "Plano"],
      "New York": ["Albany", "Brooklyn", "Buffalo", "New York City", "Queens"],
      "New Jersey": ["Edison", "Jersey City", "Newark", "Princeton"],
      Washington: ["Bellevue", "Redmond", "Seattle", "Tacoma"],
      Illinois: ["Chicago", "Naperville", "Schaumburg"],
      Massachusetts: ["Boston", "Cambridge", "Worcester"],
      Georgia: ["Alpharetta", "Atlanta", "Savannah"],
      Florida: ["Jacksonville", "Miami", "Orlando", "Tampa"],
      Virginia: ["Arlington", "Herndon", "Reston", "Richmond"],
      "North Carolina": ["Cary", "Charlotte", "Raleigh"],
    },
  },
  {
    code: "GB",
    name: "United Kingdom",
    stateLabel: "County / Region",
    statePlaceholder: "Select County / Region",
    cityLabel: "City",
    cityPlaceholder: "Select City",
    houseLabel: "House / Flat no",
    housePlaceholder: "Enter House / Flat no",
    postalLabel: "Postcode",
    postalPlaceholder: "e.g. SW1A 1AA",
    postalKeyboard: "default",
    postalMaxLength: 8,
    postalNumericOnly: false,
    postalAutoUppercase: true,
    postalRequired: true,
    postalPattern: /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i,
    postalError: "Enter a valid UK postcode (e.g. SW1A 1AA).",
    states: {
      "Greater London": ["Central London", "Croydon", "Harrow", "Ilford", "Wembley"],
      "West Midlands": ["Birmingham", "Coventry", "Wolverhampton"],
      "Greater Manchester": ["Bolton", "Manchester", "Salford", "Stockport"],
      "West Yorkshire": ["Bradford", "Leeds", "Wakefield"],
      Scotland: ["Aberdeen", "Edinburgh", "Glasgow"],
      Wales: ["Cardiff", "Newport", "Swansea"],
      "Northern Ireland": ["Belfast", "Derry", "Lisburn"],
    },
  },
  {
    code: "CA",
    name: "Canada",
    stateLabel: "Province / Territory",
    statePlaceholder: "Select Province / Territory",
    cityLabel: "City",
    cityPlaceholder: "Select City",
    houseLabel: "Unit / House / Street",
    housePlaceholder: "Enter Unit / House / Street",
    postalLabel: "Postal Code",
    postalPlaceholder: "e.g. M5V 3L9",
    postalKeyboard: "default",
    postalMaxLength: 7,
    postalNumericOnly: false,
    postalAutoUppercase: true,
    postalRequired: true,
    postalPattern: /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/i,
    postalError: "Enter a valid Canadian postal code (e.g. M5V 3L9).",
    states: {
      Ontario: ["Brampton", "Markham", "Mississauga", "Ottawa", "Toronto", "Waterloo"],
      "British Columbia": ["Burnaby", "Surrey", "Vancouver", "Victoria"],
      Alberta: ["Calgary", "Edmonton", "Red Deer"],
      Quebec: ["Laval", "Montreal", "Quebec City"],
      Manitoba: ["Brandon", "Winnipeg"],
      "Nova Scotia": ["Dartmouth", "Halifax"],
    },
  },
  {
    code: "AU",
    name: "Australia",
    stateLabel: "State / Territory",
    statePlaceholder: "Select State / Territory",
    cityLabel: "City",
    cityPlaceholder: "Select City",
    houseLabel: "Unit / House no",
    housePlaceholder: "Enter Unit / House no",
    postalLabel: "Postcode",
    postalPlaceholder: "Enter 4-digit Postcode",
    postalKeyboard: "number-pad",
    postalMaxLength: 4,
    postalNumericOnly: true,
    postalRequired: true,
    postalPattern: /^\d{4}$/,
    postalError: "Enter a valid 4-digit postcode.",
    states: {
      "New South Wales": ["Newcastle", "Parramatta", "Sydney", "Wollongong"],
      Victoria: ["Geelong", "Melbourne", "Werribee"],
      Queensland: ["Brisbane", "Gold Coast", "Sunshine Coast"],
      "Western Australia": ["Fremantle", "Perth"],
      "South Australia": ["Adelaide"],
      "Australian Capital Territory": ["Canberra"],
    },
  },
  {
    code: "AE",
    name: "United Arab Emirates",
    stateLabel: "Emirate",
    statePlaceholder: "Select Emirate",
    cityLabel: "City / Area",
    cityPlaceholder: "Select City / Area",
    houseLabel: "Villa / Flat no",
    housePlaceholder: "Enter Villa / Flat no",
    postalLabel: "PO Box",
    postalPlaceholder: "Enter PO Box number",
    postalKeyboard: "number-pad",
    postalMaxLength: 6,
    postalNumericOnly: true,
    postalRequired: true,
    postalPattern: /^\d{1,6}$/,
    postalError: "Enter a valid PO Box number (up to 6 digits).",
    states: {
      Dubai: ["Al Nahda", "Bur Dubai", "Deira", "Dubai Marina", "Jumeirah"],
      "Abu Dhabi": ["Al Ain", "Al Reem Island", "Khalifa City", "Mussafah"],
      Sharjah: ["Al Majaz", "Al Nahda", "Al Qasimia", "Muwaileh"],
      Ajman: ["Al Nuaimiya", "Al Rashidiya", "Ajman Downtown"],
      "Ras Al Khaimah": ["Al Hamra", "Al Nakheel"],
      Fujairah: ["Fujairah City", "Khor Fakkan"],
      "Umm Al Quwain": ["Umm Al Quwain City"],
    },
  },
  {
    code: "SG",
    name: "Singapore",
    stateLabel: "Region",
    statePlaceholder: "Select Region",
    cityLabel: "Planning Area",
    cityPlaceholder: "Select Planning Area",
    houseLabel: "Block / Unit no",
    housePlaceholder: "Enter Block / Unit no",
    postalLabel: "Postal Code",
    postalPlaceholder: "Enter 6-digit Postal Code",
    postalKeyboard: "number-pad",
    postalMaxLength: 6,
    postalNumericOnly: true,
    postalRequired: true,
    postalPattern: /^\d{6}$/,
    postalError: "Enter a valid 6-digit postal code.",
    states: {
      "Central Region": ["Bishan", "Bukit Merah", "Novena", "Orchard", "Toa Payoh"],
      "East Region": ["Bedok", "Pasir Ris", "Tampines"],
      "North Region": ["Sembawang", "Woodlands", "Yishun"],
      "North-East Region": ["Hougang", "Punggol", "Sengkang", "Serangoon"],
      "West Region": ["Bukit Batok", "Clementi", "Jurong East", "Jurong West"],
    },
  },
  {
    code: "DE",
    name: "Germany",
    stateLabel: "State",
    statePlaceholder: "Select State",
    cityLabel: "City",
    cityPlaceholder: "Select City",
    houseLabel: "House / Flat no",
    housePlaceholder: "Enter House / Flat no",
    postalLabel: "Postal Code (PLZ)",
    postalPlaceholder: "Enter 5-digit Postal Code",
    postalKeyboard: "number-pad",
    postalMaxLength: 5,
    postalNumericOnly: true,
    postalRequired: true,
    postalPattern: /^\d{5}$/,
    postalError: "Enter a valid 5-digit postal code.",
    states: {
      Bavaria: ["Augsburg", "Munich", "Nuremberg"],
      Berlin: ["Charlottenburg", "Kreuzberg", "Mitte"],
      Hesse: ["Darmstadt", "Frankfurt", "Wiesbaden"],
      "North Rhine-Westphalia": ["Bonn", "Cologne", "Dortmund", "Dusseldorf"],
      "Baden-Württemberg": ["Heidelberg", "Karlsruhe", "Stuttgart"],
      Hamburg: ["Altona", "Eimsbuttel", "Hamburg-Mitte"],
    },
  },
];

export const DEFAULT_COUNTRY_CONFIG: CountryLocationConfig =
  COUNTRY_LOCATIONS[0];

export function getCountryNames(): string[] {
  return COUNTRY_LOCATIONS.map((item) => item.name);
}

export function getCountryConfig(
  countryName: string
): CountryLocationConfig | undefined {
  return COUNTRY_LOCATIONS.find((item) => item.name === countryName);
}

export function getStatesForCountry(countryName: string): string[] {
  const config = getCountryConfig(countryName);
  return config ? Object.keys(config.states) : [];
}

export function getCitiesForState(
  countryName: string,
  stateName: string
): string[] {
  const config = getCountryConfig(countryName);
  if (!config) return [];
  const cities = config.states[stateName];
  if (!cities) return [];
  return [...cities, CITY_OTHER_OPTION];
}