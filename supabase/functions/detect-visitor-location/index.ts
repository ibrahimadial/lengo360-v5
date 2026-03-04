import { corsHeaders } from '../_shared/corsConfig.ts';

interface LocationData {
  country: string | null;
  currency?: string;
}

const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  'MA': 'MAD',
  'GN': 'GNF',
  'SN': 'XOF',
  'ML': 'XOF',
  'CI': 'XOF',
  'BF': 'XOF',
  'NE': 'XOF',
  'BJ': 'XOF',
  'TG': 'XOF',
  'GH': 'GHS',
  'NG': 'NGN',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const cfCountry = req.headers.get('CF-IPCountry');

    let countryCode: string | null = null;

    if (cfCountry && cfCountry !== 'XX') {
      countryCode = cfCountry.toUpperCase();
    }

    if (!countryCode) {
      const cfConnectingIP = req.headers.get('CF-Connecting-IP');
      const xForwardedFor = req.headers.get('X-Forwarded-For');
      const xRealIP = req.headers.get('X-Real-IP');

      const visitorIP = cfConnectingIP || xForwardedFor?.split(',')[0].trim() || xRealIP;

      if (visitorIP) {
        try {
          const ipResponse = await fetch(`https://ipapi.co/${visitorIP}/json/`, {
            signal: AbortSignal.timeout(3000),
            headers: {
              'User-Agent': 'Lengo360-EdgeFunction/1.0',
              'Accept': 'application/json',
            },
          });

          if (ipResponse.ok) {
            const ipData = await ipResponse.json();
            countryCode = ipData.country_code || ipData.country;
          }
        } catch (error) {
        }
      }
    }

    if (!countryCode) {
      countryCode = 'GN';
    }

    const currency = COUNTRY_CURRENCY_MAP[countryCode] || 'GNF';

    const responseData: LocationData = {
      country: countryCode,
      currency: currency,
    };

    return new Response(
      JSON.stringify(responseData),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=3600',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        country: 'GN',
        currency: 'GNF',
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
