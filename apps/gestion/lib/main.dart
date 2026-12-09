import 'package:material_ui/material_ui.dart';

import 'ui/pantalla_inicio.dart';

void main() => runApp(const GestionApp());

class GestionApp extends StatelessWidget {
  const GestionApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Zuco · Gestión',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        // 0xFFEC802B es el naranja de la marca.
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFEC802B)),
      ),
      home: const PantallaInicio(),
    );
  }
}
