<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddEstadoInscripcionesToSeminariosTable extends Migration
{
    public function up()
    {
        Schema::table('seminarios', function (Blueprint $table) {
            $table->unsignedTinyInteger('estado_inscripciones')
                ->default(1)
                ->after('cupos');
        });
    }

    public function down()
    {
        Schema::table('seminarios', function (Blueprint $table) {
            $table->dropColumn('estado_inscripciones');
        });
    }
}
