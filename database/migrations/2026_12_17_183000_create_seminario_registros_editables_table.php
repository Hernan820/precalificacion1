<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateSeminarioRegistrosEditablesTable extends Migration
{
    public function up()
    {
        Schema::create('seminario_registros_editables', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('seminario_id');
            $table->string('origen_tipo', 30)->default('wpforms');
            $table->unsignedBigInteger('origen_id');
            $table->string('nombre');
            $table->string('telefono', 30)->nullable();
            $table->string('email')->nullable();
            $table->text('notas')->nullable();
            $table->boolean('activo')->default(true);
            $table->unsignedBigInteger('creado_por')->nullable();
            $table->unsignedBigInteger('editado_por')->nullable();
            $table->timestamps();

            $table->foreign('seminario_id')
                ->references('id')
                ->on('seminarios')
                ->onDelete('restrict');

            $table->foreign('creado_por')
                ->references('id')
                ->on('users')
                ->onDelete('restrict');

            $table->foreign('editado_por')
                ->references('id')
                ->on('users')
                ->onDelete('restrict');

            $table->unique(['origen_tipo', 'origen_id'], 'seminario_registros_editables_origen_unique');
            $table->index(['seminario_id', 'activo'], 'seminario_registros_editables_seminario_activo_index');
        });
    }

    public function down()
    {
        Schema::dropIfExists('seminario_registros_editables');
    }
}
