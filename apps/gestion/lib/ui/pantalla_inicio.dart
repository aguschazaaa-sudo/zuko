import 'package:material_ui/material_ui.dart';

/// Primera pantalla del panel. Todavía no hay otras.
class PantallaInicio extends StatelessWidget {
  const PantallaInicio({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Zuco · Gestión')),
      body: const Center(child: Text('Todavía no hay pantallas.')),
    );
  }
}
