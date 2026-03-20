<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('user_transcriptors', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('transcricao_id');
            $table->timestamps();
            $table->softDeletes();

            $table->foreign('user_id')->references('id')->on('people');
            $table->foreign('transcricao_id')->references('id')->on('transcriptors');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('User_transcriptors', function (Blueprint $table) {
            $table->dropForeign('User_transcriptors_user_id_foreign');
            $table->dropForeign('User-transcriptors_transcriptors_id_foreign');
        });

        Schema::dropIfExists('user_transcriptors');
    }
};
