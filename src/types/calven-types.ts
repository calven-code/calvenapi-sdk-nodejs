/** Copyright 2023 Calven Pty Ltd

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, 
provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED “AS IS” AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE 
INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY 
SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, 
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION 
WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

*/

export enum CalvenResultCode {
  SUCCESS = 0,
  USERNOTFOUND = 1,
  LOCATIONNOTFOUND = 2,
  /** An occupancy or presence event is too far in the future, or time off has an invalid date range. */
  INVALIDDATE = 3,
  FAILURE = 4,
}

export enum CalvenLocationType {
  LOCATION = 'location',
  LEVEL = 'level',
  PLACE = 'place',
  SPACE = 'space',
  ZONE = 'zone',
}

const locationTypeMap = new Map<string, CalvenLocationType>(
  Object.values(CalvenLocationType).map((v) => [v, v])
)

export function calvenLocationTypeFromString(
  value: string
): CalvenLocationType | undefined {
  return locationTypeMap.get(value)
}

export interface CalvenEventResult {
  eventId: string
  resultCode: CalvenResultCode
  message?: string
}
