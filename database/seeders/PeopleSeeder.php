<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\People;

class PeopleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        /*People::create([
            'name'=>'Bruno',
            'cargo'=>'Coordenador TI',
        ]);*/
        $User = People::onlyTrashed()->find(2);
        /*$User->update([
            'cargo'=>'Coordenador TI',
            'telefone'=>'+55 (65) 99918-4168',
        ]);*/
        /*$User->delete();*/
        $User->restore();
    }
}
