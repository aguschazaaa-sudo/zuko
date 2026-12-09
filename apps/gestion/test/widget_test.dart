// Corre sólo en CI (ADR 008): en la máquina de Agus no se testea.

import 'package:flutter_test/flutter_test.dart';
import 'package:gestion/main.dart';

void main() {
  testWidgets('La pantalla de inicio avisa que no hay pantallas',
      (WidgetTester tester) async {
    await tester.pumpWidget(const GestionApp());

    // Positivo: el texto de la pantalla nueva aparece una vez.
    expect(find.text('Todavía no hay pantallas.'), findsOneWidget);

    // Negativo: no quedó el contador del ejemplo.
    expect(find.text('0'), findsNothing);
  });
}
