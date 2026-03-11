<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Cache;

class MeetingController extends Controller
{
    private string $geminiKey;
    private string $geminiUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

    public function __construct()
    {
        $this->geminiKey = config('services.gemini.key');
    }

    /**
     * Exibe a página principal
     */
    public function index()
    {
        return view('meeting.index');
    }

    /**
     * Recebe o áudio em base64, transcreve e sumariza via Gemini
     */
    public function processAudio(Request $request)
    {
        $request->validate([
            'audio_base64' => 'required|string',
            'mime_type'    => 'required|string',
            'session_id'   => 'required|string',
        ]);

        $sessionId  = $request->session_id;
        $audioData  = $request->audio_base64;
        $mimeType   = $request->mime_type;

        // 1) Transcreve o chunk de áudio
        $transcript = $this->transcribeAudio($audioData, $mimeType);

        if (!$transcript) {
            return response()->json(['error' => 'Não foi possível transcrever o áudio.'], 500);
        }

        // 2) Acumula transcrição na sessão (Cache)
        $fullTranscript = Cache::get("transcript_{$sessionId}", '');
        $fullTranscript .= ' ' . $transcript;
        Cache::put("transcript_{$sessionId}", $fullTranscript, now()->addHours(2));

        // 3) Gera ata resumida e detalhada
        $atas = $this->generateAtas($fullTranscript);

        // 4) Salva no cache para polling
        Cache::put("atas_{$sessionId}", $atas, now()->addHours(2));

        return response()->json([
            'transcript'    => $transcript,
            'ata_resumida'  => $atas['resumida'],
            'ata_detalhada' => $atas['detalhada'],
        ]);
    }

    /**
     * Retorna as atas atuais (para polling)
     */
    public function getAtas(Request $request)
    {
        $sessionId = $request->query('session_id');
        $atas = Cache::get("atas_{$sessionId}", [
            'resumida'  => '',
            'detalhada' => '',
        ]);

        return response()->json($atas);
    }

    /**
     * Limpa a sessão de reunião
     */
    public function clearSession(Request $request)
    {
        $sessionId = $request->session_id;
        Cache::forget("transcript_{$sessionId}");
        Cache::forget("atas_{$sessionId}");

        return response()->json(['message' => 'Sessão encerrada.']);
    }

    // -------------------------------------------------------------------------
    // Métodos privados
    // -------------------------------------------------------------------------

    private function transcribeAudio(string $base64Audio, string $mimeType): ?string
    {
        $payload = [
            'contents' => [
                [
                    'parts' => [
                        [
                            'inline_data' => [
                                'mime_type' => $mimeType,
                                'data'      => $base64Audio,
                            ],
                        ],
                        [
                            'text' => 'Transcreva exatamente o que foi dito neste áudio em português brasileiro. Retorne apenas a transcrição, sem comentários adicionais.',
                        ],
                    ],
                ],
            ],
        ];

        $response = Http::withQueryParameters(['key' => $this->geminiKey])
            ->timeout(30)
            ->post($this->geminiUrl, $payload);

        if ($response->failed()) {
            \Log::error('Gemini transcription error', ['body' => $response->body()]);
            return null;
        }

        return $response->json('candidates.0.content.parts.0.text');
    }

    private function generateAtas(string $fullTranscript): array
    {
        $prompt = <<<PROMPT
Você é um assistente especializado em criar atas de reunião.

Com base na transcrição abaixo, gere:

1. **ATA RESUMIDA**: Um resumo executivo em bullet points com os principais tópicos, decisões e encaminhamentos. Máximo 15 linhas.

2. **ATA DETALHADA**: Uma ata completa e formal com tudo que foi discutido, organizada por tópicos, incluindo todos os pontos levantados, argumentos e conclusões.

Transcrição completa:
$fullTranscript

Responda APENAS em JSON válido com este formato exato:
{
  "resumida": "texto da ata resumida aqui",
  "detalhada": "texto da ata detalhada aqui"
}
PROMPT;

        $payload = [
            'contents' => [
                [
                    'parts' => [
                        ['text' => $prompt],
                    ],
                ],
            ],
            'generationConfig' => [
                'responseMimeType' => 'application/json',
            ],
        ];

        $response = Http::withQueryParameters(['key' => $this->geminiKey])
            ->timeout(60)
            ->post($this->geminiUrl, $payload);

        if ($response->failed()) {
            \Log::error('Gemini atas error', ['body' => $response->body()]);
            return ['resumida' => '', 'detalhada' => ''];
        }

        $text = $response->json('candidates.0.content.parts.0.text');

        try {
            $decoded = json_decode($text, true, 512, JSON_THROW_ON_ERROR);
            return [
                'resumida'  => $decoded['resumida']  ?? '',
                'detalhada' => $decoded['detalhada'] ?? '',
            ];
        } catch (\Throwable $e) {
            return ['resumida' => $text, 'detalhada' => $text];
        }
    }
}