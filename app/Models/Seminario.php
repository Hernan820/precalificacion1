<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Seminario extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'titulo',
        'tipo_seminario',
        'slug',
        'resumen',
        'descripcion',
        'fecha',
        'hora_inicio',
        'hora_fin',
        'registro_hasta',
        'lugar',
        'direccion',
        'ciudad',
        'estado',
        'mapa_url',
        'modalidad',
        'cupos',
        'estado_inscripciones',
        'tipo_registro',
        'telefono',
        'imagen',
        'formulario_id',
        'justificacion_eliminacion',
        'estatus',
        'activo',
    ];

    protected $casts = [
        'fecha' => 'date',
        'registro_hasta' => 'datetime',
        'activo' => 'boolean',
        'estado_inscripciones' => 'boolean',
    ];

    public function registrosManuales(): HasMany
    {
        return $this->hasMany(SeminarioRegistroManual::class);
    }

    public function registrosEditables(): HasMany
    {
        return $this->hasMany(SeminarioRegistroEditable::class);
    }
}
