<?php

namespace App\Http\Controllers;

use App\Models\Seminario;
use App\Models\SeminarioRegistroEditable;
use App\Models\SeminarioRegistroManual;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\semiExport;

class SeminarioController extends Controller
{
    private const TIMEZONE_SEMINARIOS = 'America/New_York';

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        //
    }

    public function disponibles()
    {
        return Seminario::query()
            ->where('activo', true)
            ->where('estatus', 'publicado')
            ->whereDate('fecha', '>=', Carbon::today(self::TIMEZONE_SEMINARIOS))
            ->orderBy('fecha')
            ->get(['id', 'titulo', 'fecha', 'formulario_id']);
    }

    public function finalizados()
    {
        return Seminario::query()
            ->where('activo', true)
            ->whereIn('estatus', ['publicado', 'finalizado'])
            ->whereDate('fecha', '<', Carbon::today(self::TIMEZONE_SEMINARIOS))
            ->orderByDesc('fecha')
            ->get(['id', 'titulo', 'fecha', 'formulario_id']);
    }

    public function eliminados()
    {
        return Seminario::withTrashed()
            ->where('activo', true)
            ->whereIn('estatus', ['publicado', 'finalizado'])
            ->whereDate('fecha', '>=', Carbon::today(self::TIMEZONE_SEMINARIOS))
            ->where(function ($query) {
                $query->whereNotNull('seminarios.deleted_at')
                    ->orWhereExists(function ($registros) {
                        $registros->selectRaw('1')
                            ->from('wp_wpforms_db as wpforms')
                            ->join('estadoregistros as estados', 'estados.id_form', '=', 'wpforms.form_id')
                            ->where('estados.estado', 0)
                            ->where(function ($coincidencias) {
                                $coincidencias->whereRaw(
                                    "wpforms.form_value COLLATE utf8mb4_unicode_520_ci LIKE (CONCAT('%s:6:\"estado\";s:%:\"%', DATE_FORMAT(seminarios.fecha, '%Y-%m-%d'), '%\";%') COLLATE utf8mb4_unicode_520_ci)"
                                )->orWhere(function ($slug) {
                                    $slug->whereColumn('wpforms.form_post_id', 'seminarios.formulario_id')
                                        ->whereRaw(
                                            "wpforms.form_value COLLATE utf8mb4_unicode_520_ci LIKE (CONCAT('%s:6:\"estado\";s:%:\"', seminarios.slug COLLATE utf8mb4_unicode_520_ci, '\";%') COLLATE utf8mb4_unicode_520_ci)"
                                        );
                                });
                            });
                    });
            })
            ->orderBy('fecha')
            ->get(['id', 'titulo', 'fecha', 'formulario_id', 'deleted_at']);
    }

    public function registros($seminarioId)
    {
        $seminario = Seminario::findOrFail($seminarioId);
        $this->asegurarSeminarioConsultable($seminario);

        $slugSerializado = sprintf(
            '%%s:6:"estado";s:%d:"%s";%%',
            strlen($seminario->slug),
            $seminario->slug
        );
        $fechaSerializada = sprintf(
            '%%s:6:"estado";s:%%:"%%%s%%";%%',
            $seminario->fecha->format('Y-m-d')
        );

        $sql = "SELECT wp_wpforms_db.form_id, wp_wpforms_db.form_value, wp_wpforms_db.form_date,
            wp_wpforms_db.form_post_id,
            (SELECT COUNT(*) FROM seguimientos
                WHERE seguimientos.id_fomrscontigo = wp_wpforms_db.form_id) as total_seguimiento,
            estadoregistros.estado
            FROM wp_wpforms_db
            LEFT JOIN seguimientos
                ON seguimientos.id_fomrscontigo = wp_wpforms_db.form_id
            LEFT JOIN estadoregistros
                ON estadoregistros.id_form = wp_wpforms_db.form_id
            WHERE wp_wpforms_db.form_value LIKE ?";

        $bindings = [$fechaSerializada];
        if ($seminario->formulario_id) {
            $sql .= " OR (wp_wpforms_db.form_post_id = ?
                AND wp_wpforms_db.form_value LIKE ?)";
            $bindings[] = $seminario->formulario_id;
            $bindings[] = $slugSerializado;
        }

        $sql .= "
            GROUP BY wp_wpforms_db.form_id";

        $registros = DB::select($sql, $bindings);
        $copias = SeminarioRegistroEditable::query()
            ->where('seminario_id', $seminario->id)
            ->where('origen_tipo', 'wpforms')
            ->where('activo', true)
            ->get()
            ->keyBy('origen_id');

        foreach ($registros as $registro) {
            $copia = $copias->get((int) $registro->form_id);
            $registro->editable = $copia ? true : false;
            $registro->registro_editable = $copia ? [
                'nombre' => $copia->nombre,
                'telefono' => $copia->telefono,
                'email' => $copia->email,
                'notas' => $copia->notas,
            ] : null;
        }

        return response()->json($registros);
    }

    public function registrosEliminados($seminarioId)
    {
        $seminario = Seminario::withTrashed()->findOrFail($seminarioId);
        $this->asegurarSeminarioConsultable($seminario);

        $fechaSerializada = sprintf(
            '%%s:6:"estado";s:%%:"%%%s%%";%%',
            $seminario->fecha->format('Y-m-d')
        );
        $query = DB::table('wp_wpforms_db')
            ->leftJoin('seguimientos', 'seguimientos.id_fomrscontigo', '=', 'wp_wpforms_db.form_id')
            ->leftJoin('estadoregistros', 'estadoregistros.id_form', '=', 'wp_wpforms_db.form_id')
            ->select(
                'wp_wpforms_db.form_id',
                'wp_wpforms_db.form_value',
                'wp_wpforms_db.form_date',
                'wp_wpforms_db.form_post_id',
                'estadoregistros.estado'
            )
            ->selectRaw('(SELECT COUNT(*) FROM seguimientos WHERE seguimientos.id_fomrscontigo = wp_wpforms_db.form_id) as total_seguimiento')
            ->where(function ($coincidencias) use ($seminario, $fechaSerializada) {
                $coincidencias->where('wp_wpforms_db.form_value', 'like', $fechaSerializada);

                if ($seminario->formulario_id) {
                    $slugSerializado = sprintf(
                        '%%s:6:"estado";s:%d:"%s";%%',
                        strlen($seminario->slug),
                        $seminario->slug
                    );
                    $coincidencias->orWhere(function ($slug) use ($seminario, $slugSerializado) {
                        $slug->where('wp_wpforms_db.form_post_id', $seminario->formulario_id)
                            ->where('wp_wpforms_db.form_value', 'like', $slugSerializado);
                    });
                }
            });

        if (!$seminario->trashed()) {
            $query->where('estadoregistros.estado', 0);
        }

        $query->groupBy('wp_wpforms_db.form_id');

        return response()->json($query->get());
    }

    public function registroParaEdicion(Seminario $seminario, $formId)
    {
        $this->asegurarSeminarioConsultable($seminario);

        $registroEditable = SeminarioRegistroEditable::query()
            ->where('seminario_id', $seminario->id)
            ->where('origen_tipo', 'wpforms')
            ->where('origen_id', $formId)
            ->where('activo', true)
            ->first();

        if ($registroEditable) {
            return response()->json([
                'origen' => 'editable',
                'form_id' => (int) $formId,
                'datos' => [
                    'nombre' => $registroEditable->nombre,
                    'telefono' => $registroEditable->telefono,
                    'email' => $registroEditable->email,
                    'notas' => $registroEditable->notas,
                ],
            ]);
        }

        $registroWpforms = DB::table('wp_wpforms_db')
            ->where('form_id', $formId)
            ->first(['form_id', 'form_post_id', 'form_value', 'form_date']);

        abort_unless($registroWpforms, 404);

        $valorFormulario = (string) $registroWpforms->form_value;
        $pertenecePorFecha = Str::contains($valorFormulario, $seminario->fecha->format('Y-m-d'));
        $pertenecePorFormularioYSlug = $seminario->formulario_id
            && (int) $registroWpforms->form_post_id === (int) $seminario->formulario_id
            && Str::contains($valorFormulario, $seminario->slug);

        abort_unless($pertenecePorFecha || $pertenecePorFormularioYSlug, 404);

        $valores = $this->deserializarFormulario($valorFormulario);
        abort_unless(is_array($valores), 422, 'El registro de WPForms no contiene datos serializados válidos.');

        return response()->json([
            'origen' => 'wpforms',
            'form_id' => (int) $registroWpforms->form_id,
            'datos' => [
                'nombre' => $this->obtenerValorFormulario($valores, [
                    'nombre', 'name', 'nombres', 'nombre completo',
                ]),
                'telefono' => $this->obtenerValorFormulario($valores, [
                    'telefono', 'teléfono', 'phone', 'numero de telefono', 'número de teléfono',
                ]),
                'email' => $this->obtenerValorFormulario($valores, [
                    'email', 'correo', 'correo electronico', 'correo electrónico', 'e mail',
                ]),
                'notas' => $this->obtenerValorFormulario($valores, [
                    'notas', 'notes', 'comentario', 'comentario o mensaje', 'mensaje', 'message',
                ]),
            ],
        ]);
    }

    public function guardarRegistroEditable(Request $request, Seminario $seminario, $formId)
    {
        abort_unless(Auth::user() && Auth::user()->hasRole('administrador'), 403);
        $this->asegurarSeminarioConsultable($seminario);

        $datos = $request->validate([
            'nombre' => ['required', 'string', 'max:255'],
            'telefono' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'notas' => ['nullable', 'string', 'max:2000'],
        ]);

        $registroWpforms = DB::table('wp_wpforms_db')
            ->where('form_id', $formId)
            ->first(['form_id', 'form_post_id', 'form_value']);

        abort_unless($registroWpforms, 404);

        $valorFormulario = (string) $registroWpforms->form_value;
        $pertenecePorFecha = Str::contains($valorFormulario, $seminario->fecha->format('Y-m-d'));
        $pertenecePorFormularioYSlug = $seminario->formulario_id
            && (int) $registroWpforms->form_post_id === (int) $seminario->formulario_id
            && Str::contains($valorFormulario, $seminario->slug);

        abort_unless($pertenecePorFecha || $pertenecePorFormularioYSlug, 404);

        $registroEditable = SeminarioRegistroEditable::query()
            ->where('origen_tipo', 'wpforms')
            ->where('origen_id', $formId)
            ->first();

        if ($registroEditable) {
            abort_unless((int) $registroEditable->seminario_id === (int) $seminario->id, 404);

            $registroEditable->update([
                'nombre' => $datos['nombre'],
                'telefono' => $datos['telefono'] ?? null,
                'email' => $datos['email'] ?? null,
                'notas' => $datos['notas'] ?? null,
                'activo' => true,
                'editado_por' => Auth::id(),
            ]);
        } else {
            $registroEditable = SeminarioRegistroEditable::create([
                'seminario_id' => $seminario->id,
                'origen_tipo' => 'wpforms',
                'origen_id' => $formId,
                'nombre' => $datos['nombre'],
                'telefono' => $datos['telefono'] ?? null,
                'email' => $datos['email'] ?? null,
                'notas' => $datos['notas'] ?? null,
                'activo' => true,
                'creado_por' => Auth::id(),
                'editado_por' => Auth::id(),
            ]);
        }

        return response()->json([
            'message' => 'El registro se guardó correctamente.',
            'registro' => $registroEditable,
        ]);
    }

    public function registrarManual(Request $request, Seminario $seminario)
    {
        abort_unless(
            $seminario->activo
                && in_array($seminario->estatus, ['publicado', 'finalizado'], true),
            404
        );

        $datos = $request->validate([
            'nombre' => ['required', 'string', 'max:255'],
            'telefono' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'notas' => ['nullable', 'string', 'max:2000'],
            'confirmar_duplicado' => ['nullable', 'boolean'],
        ]);

        if (blank($datos['telefono'] ?? null) && blank($datos['email'] ?? null)) {
            return response()->json([
                'message' => 'Indica al menos un teléfono o correo electrónico.',
                'errors' => [
                    'telefono' => ['Indica al menos un teléfono o correo electrónico.'],
                    'email' => ['Indica al menos un teléfono o correo electrónico.'],
                ],
            ], 422);
        }

        $coincidencias = $this->buscarDuplicadosSeminario(
            $seminario,
            $datos['telefono'] ?? null,
            $datos['email'] ?? null
        );

        if ($coincidencias->isNotEmpty() && !$request->boolean('confirmar_duplicado')) {
            return response()->json([
                'message' => 'Se encontraron posibles registros duplicados.',
                'duplicado' => true,
                'coincidencias' => $coincidencias,
            ], 409);
        }

        $registro = SeminarioRegistroManual::create([
            'seminario_id' => $seminario->id,
            'user_id' => Auth::id(),
            'nombre' => $datos['nombre'],
            'telefono' => filled($datos['telefono'] ?? null) ? trim($datos['telefono']) : null,
            'email' => filled($datos['email'] ?? null) ? strtolower(trim($datos['email'])) : null,
            'notas' => $datos['notas'] ?? null,
        ]);

        return response()->json([
            'message' => 'El cliente se registró correctamente.',
            'registro' => $registro->load('captador:id,name'),
        ], 201);
    }

    private function buscarDuplicadosSeminario(Seminario $seminario, $telefono, $email)
    {
        $coincidencias = collect();
        $telefonoNormalizado = $this->normalizarTelefono($telefono);
        $emailNormalizado = filled($email) ? strtolower(trim($email)) : null;

        SeminarioRegistroManual::query()
            ->where('seminario_id', $seminario->id)
            ->get(['id', 'nombre', 'telefono', 'email'])
            ->each(function ($registro) use (
                &$coincidencias,
                $telefonoNormalizado,
                $emailNormalizado
            ) {
                $porTelefono = $telefonoNormalizado
                    && $this->telefonosParecidos($telefonoNormalizado, $this->normalizarTelefono($registro->telefono));
                $porEmail = $emailNormalizado
                    && filled($registro->email)
                    && $emailNormalizado === strtolower(trim($registro->email));

                if ($porTelefono || $porEmail) {
                    $coincidencias->push([
                        'origen' => 'manual',
                        'id' => $registro->id,
                        'nombre' => $registro->nombre,
                        'coincide_por' => $porTelefono && $porEmail ? 'telefono y correo' : ($porTelefono ? 'telefono' : 'correo'),
                    ]);
                }
            });

        $entradasWeb = DB::table('wp_wpforms_db')
            ->where(function ($query) use ($seminario) {
                $query->where('form_value', 'like', '%' . $seminario->fecha->format('Y-m-d') . '%');

                if ($seminario->formulario_id) {
                    $query->orWhere(function ($slugQuery) use ($seminario) {
                        $slugQuery->where('form_post_id', $seminario->formulario_id)
                            ->where('form_value', 'like', '%' . $seminario->slug . '%');
                    });
                }
            })
            ->get(['form_id', 'form_value']);

        foreach ($entradasWeb as $entrada) {
            $valores = $this->deserializarFormulario($entrada->form_value);
            if (!is_array($valores)) {
                continue;
            }

            $telefonoWeb = $this->obtenerValorFormulario($valores, [
                'telefono', 'phone',
            ]);
            $emailWeb = $this->obtenerValorFormulario($valores, [
                'email', 'correo', 'correo electronico', 'e mail',
            ]);

            $porTelefono = $telefonoNormalizado
                && $this->telefonosParecidos($telefonoNormalizado, $this->normalizarTelefono($telefonoWeb));
            $porEmail = $emailNormalizado
                && filled($emailWeb)
                && $emailNormalizado === strtolower(trim($emailWeb));

            if ($porTelefono || $porEmail) {
                $coincidencias->push([
                    'origen' => 'web',
                    'id' => $entrada->form_id,
                    'nombre' => $this->obtenerValorFormulario($valores, ['nombre', 'name']) ?: null,
                    'coincide_por' => $porTelefono && $porEmail ? 'telefono y correo' : ($porTelefono ? 'telefono' : 'correo'),
                ]);
            }
        }

        return $coincidencias->unique(function ($coincidencia) {
            return $coincidencia['origen'] . ':' . $coincidencia['id'];
        })->values();
    }

    private function normalizarTelefono($telefono)
    {
        if (!filled($telefono)) {
            return null;
        }

        $digitos = preg_replace('/\D+/', '', (string) $telefono);
        return $digitos ?: null;
    }

    private function telefonosParecidos($telefonoA, $telefonoB)
    {
        if (!$telefonoA || !$telefonoB) {
            return false;
        }

        if ($telefonoA === $telefonoB) {
            return true;
        }

        if (strlen($telefonoA) >= 10 && strlen($telefonoB) >= 10) {
            return substr($telefonoA, -10) === substr($telefonoB, -10);
        }

        return false;
    }

    private function deserializarFormulario($valor)
    {
        $datos = @unserialize($valor, ['allowed_classes' => false]);
        if (!is_array($datos)) {
            $datos = @unserialize(stripslashes($valor), ['allowed_classes' => false]);
        }

        return is_array($datos) ? $datos : null;
    }

    private function obtenerValorFormulario(array $valores, array $nombres)
    {
        foreach ($valores as $clave => $valor) {
            if (!is_string($clave)) {
                continue;
            }

            $claveNormalizada = $this->normalizarCampoFormulario($clave);
            foreach ($nombres as $nombre) {
                if ($claveNormalizada === $this->normalizarCampoFormulario($nombre)) {
                    return is_scalar($valor) ? trim((string) $valor) : null;
                }
            }
        }

        return null;
    }

    private function normalizarCampoFormulario($campo)
    {
        $campo = mb_strtolower((string) $campo, 'UTF-8');
        $campo = strtr($campo, [
            'á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u',
        ]);

        return preg_replace('/[^a-z0-9]+/', '', $campo);
    }

    public function exportarRegistros($seminarioId)
    {
        $seminario = Seminario::findOrFail($seminarioId);
        $this->asegurarSeminarioConsultable($seminario);

        return Excel::download(
            new semiExport(
                null,
                $seminario->formulario_id,
                $seminario->slug,
                $seminario->fecha->format('Y-m-d')
            ),
            'registros-' . $seminario->slug . '.xlsx'
        );
    }

    private function asegurarSeminarioConsultable(Seminario $seminario)
    {
        abort_unless(
            $seminario->activo
                && in_array($seminario->estatus, ['publicado', 'finalizado'], true),
            404
        );
    }

    /**
     * Show the form for creating a new resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        $slugBase = Str::slug((string) $request->input('titulo'));
        $slug = $slugBase;
        $suffix = 2;

        while (Seminario::withTrashed()->where('slug', $slug)->exists()) {
            $suffixText = '-' . $suffix++;
            $slug = Str::limit($slugBase, 255 - strlen($suffixText), '') . $suffixText;
        }

        $request->merge([
            'slug' => $slug,
            'formulario_id' => $request->input('formulario_id', 4871) ?: 4871,
        ]);

        $datos = $request->validate([
            'titulo' => ['required', 'string', 'max:255'],
            'tipo_seminario' => ['required', 'in:primeros-compradores,inversion'],
            'slug' => ['required', 'string', 'max:255', 'alpha_dash', 'unique:seminarios,slug'],
            'resumen' => ['nullable', 'string', 'max:500'],
            'descripcion' => ['nullable', 'string', 'max:2000'],
            'formulario_id' => ['nullable', 'integer', 'min:1'],
            'fecha' => ['required', 'date'],
            'hora_inicio' => ['required', 'date_format:H:i'],
            'hora_fin' => ['required', 'date_format:H:i', 'after:hora_inicio'],
            'registro_hasta' => ['required', 'date_format:Y-m-d\\TH:i'],
            'lugar' => ['required', 'string', 'max:255'],
            'direccion' => ['required', 'string', 'max:500'],
            'ciudad' => ['required', 'string', 'max:150'],
            'estado' => ['required', 'string', 'max:150'],
            'mapa_url' => ['nullable', 'url', 'max:500'],
            'modalidad' => ['required', 'in:presencial,virtual,hibrida'],
            'cupos' => ['required', 'integer', 'min:1'],
            'estado_inscripciones' => ['nullable', 'boolean'],
            // 'tipo_registro' => ['required', 'in:ambos,cliente,codeudor'],
            'telefono' => ['required', 'string', 'regex:/^\+1 \(\d{3}\) \d{3}-\d{4}$/'],
            'imagen' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'estatus' => ['required', 'in:borrador,publicado,finalizado,cancelado'],
            'activo' => ['nullable', 'boolean'],
        ], [
            'slug.unique' => 'No se pudo generar un identificador único para el seminario. Intenta nuevamente.',
            'telefono.regex' => 'Ingresa un teléfono completo con el formato +1 (123) 456-7890.',
        ]);

        if (!empty($datos['registro_hasta'])) {
            $datos['registro_hasta'] = Carbon::createFromFormat(
                'Y-m-d\\TH:i',
                $datos['registro_hasta']
            );
        }

        $datos['activo'] = $request->boolean('activo');
        $datos['estado_inscripciones'] = $request->boolean('estado_inscripciones');

        if ($request->hasFile('imagen')) {
            $datos['imagen'] = $request->file('imagen')->store('seminarios', 'public');
        }

        Seminario::create($datos);

        return redirect()
            ->route('seminarios.mantenimiento')
            ->with('success', 'El seminario se creó correctamente.');
    }

    /**
     * Display the specified resource.
     *
     * @param  \App\Models\Seminario  $seminario
     * @return \Illuminate\Http\Response
     */
    public function show(Seminario $seminario)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param  \App\Models\Seminario  $seminario
     * @return \Illuminate\Http\Response
     */
    public function edit(Seminario $seminario)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \App\Models\Seminario  $seminario
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request, Seminario $seminario)
    {
        $slugBase = Str::slug((string) $request->input('titulo'));
        $slug = $slugBase;
        $suffix = 2;

        while (Seminario::withTrashed()->where('slug', $slug)->where('id', '!=', $seminario->id)->exists()) {
            $suffixText = '-' . $suffix++;
            $slug = Str::limit($slugBase, 255 - strlen($suffixText), '') . $suffixText;
        }

        $datos = $request->validate([
            'titulo' => ['required', 'string', 'max:255'],
            'tipo_seminario' => ['required', 'in:primeros-compradores,inversion'],
            'resumen' => ['nullable', 'string', 'max:500'],
            'descripcion' => ['nullable', 'string', 'max:2000'],
            'formulario_id' => ['nullable', 'integer', 'min:1'],
            'fecha' => ['required', 'date'],
            'hora_inicio' => ['required', 'date_format:H:i'],
            'hora_fin' => ['required', 'date_format:H:i', 'after:hora_inicio'],
            'registro_hasta' => ['required', 'date_format:Y-m-d\\TH:i'],
            'lugar' => ['required', 'string', 'max:255'],
            'direccion' => ['required', 'string', 'max:500'],
            'ciudad' => ['required', 'string', 'max:150'],
            'estado' => ['required', 'string', 'max:150'],
            'mapa_url' => ['nullable', 'url', 'max:500'],
            'modalidad' => ['required', 'in:presencial,virtual,hibrida'],
            'cupos' => ['required', 'integer', 'min:1'],
            'estado_inscripciones' => ['nullable', 'boolean'],
            'telefono' => ['required', 'string', 'regex:/^\+1 \(\d{3}\) \d{3}-\d{4}$/'],
            'imagen' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'estatus' => ['required', 'in:borrador,publicado,finalizado,cancelado'],
            'activo' => ['nullable', 'boolean'],
        ], [
            'telefono.regex' => 'Ingresa un teléfono completo con el formato +1 (123) 456-7890.',
        ]);

        $datos['slug'] = $slug;
        $datos['registro_hasta'] = Carbon::createFromFormat(
            'Y-m-d\\TH:i',
            $datos['registro_hasta']
        );
        $datos['activo'] = $request->boolean('activo');
        $datos['estado_inscripciones'] = $request->boolean('estado_inscripciones');

        if ($request->hasFile('imagen')) {
            $datos['imagen'] = $request->file('imagen')->store('seminarios', 'public');
        }

        $seminario->update($datos);

        return redirect()
            ->route('seminarios.mantenimiento')
            ->with('success', 'El seminario se actualizó correctamente.');
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\Seminario  $seminario
     * @return \Illuminate\Http\Response
     */
    public function destroy(Request $request, Seminario $seminario)
    {
        $datos = $request->validate([
            'justificacion_eliminacion' => ['required', 'string', 'max:2000'],
        ]);

        DB::transaction(function () use ($seminario, $datos) {
            $seminario->justificacion_eliminacion = $datos['justificacion_eliminacion'];
            $seminario->save();
            $seminario->delete();
        });

        return redirect()
            ->route('seminarios.mantenimiento')
            ->with('success', 'El seminario se eliminó correctamente.');
    }
}
