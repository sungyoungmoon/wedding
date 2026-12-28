/*
  WEDDING DETAILS — change these in one place.
  Everything marked (placeholder) still needs your real info.
*/
window.WEDDING = {
  couple: {
    // American style: bride's name first
    one: 'Megan',
    two: 'Sungyoung',
    brand: 'Megan & Sungyoung',                  // top bar + footer
    fullNames: 'Megan Gullett & Sungyoung Moon', // footer
  },

  // Date + time of the ceremony, at the venue's local time.
  // Campbellsville, KY is on Eastern Time; in July that is UTC-4 ("-04:00").
  // The "-04:00" keeps the countdown + calendar file right for guests in other
  // time zones too (for example, family in Korea).
  date: '2027-07-24T16:00:00-04:00',      // (time is a placeholder: 4 PM)
  endDate: '2027-07-24T22:00:00-04:00',   // (placeholder: 10 PM)
  dateText: 'Saturday, July 24, 2027',
  dateShort: 'July 24, 2027',
  dateDots: '07 · 24 · 2027',
  timeText: '4:00 PM',                    // (placeholder)

  rsvpBy: 'June 1, 2027',    // (placeholder) reply-by date
  rsvpByShort: 'June 1',

  venue: {
    name: 'Campbellsville Country Club',
    address: '3064 Hodgenville Rd, Campbellsville, KY 42718',
    note: 'Ceremony and reception are in the same place.', // (placeholder: check this)
  },

  maxPartySize: 6,           // most people one reply can bring (incl. the guest)

  // RSVP replies go to our Google Sheet. Paste the Sheet's "Web app URL" here
  // (it ends with /exec — see backend/HOW-TO-CONNECT-GOOGLE-SHEET.md).
  // Empty = preview: replies stay in the browser on this Mac; on the real website the
  // RSVP form says "opens soon" until this is filled in.
  rsvp: {
    sheetUrl: '',
  },

  /*
    GIFT REGISTRY (American style). One card per item.
    - Store registry: paste its link into `url`. Empty url = "Link coming soon".
    - House fund (`fund: true`): our own fund, NO fees. Guests send money with
      Venmo or Zelle. Fill in `fund.venmo` and `fund.zelle` below.
    - Delete an item to remove its card. Delete them all to hide the whole section.
    - icon: 'gift' | 'trip' | 'home' | 'bag'
  */
  registry: {
    items: [
      { icon: 'gift', store: 'Amazon', title: 'Amazon registry', text: 'A few favorite things for our home, shipped right to our door.', cta: 'View registry', url: 'https://www.amazon.com/wedding/guest-view/33M79CPFE21QW' },
      { icon: 'home', store: 'Venmo · Zelle', title: 'House fund', text: 'Help us save for our first house together.', cta: 'Give to our fund', fund: true },
    ],
    fund: {
      venmo: 'sungyoungmoon',   // Venmo username, without the @
      zelle: '(562) 292-2924',   // the phone number (or email) your Zelle uses
      zelleQR: 'images/zelle-qr.png',   // Zelle QR code (cropped from the bank app). Empty = no QR
    },
  },
};
