import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { Card } from "@/components/card";
import { Empty, ErrorLine } from "@/components/load";
import { MyPage } from "@/components/my-page";
import { PersonRow } from "@/components/person-row";
import { SmallButton } from "@/components/small-button";
import { myCrushes, setCrush } from "@/services/people";
import { useAction, useRemote } from "@/state/use-remote";

export default function CrushesScreen() {
  const { data, error, reload } = useRemote("paqueras", myCrushes);
  const action = useAction();
  return (
    <MyPage title="Paqueras" current="paqueras">
      <Card main>
        <AppText variant="title1" accessibilityRole="header" aria-level={1}>
          Paqueras
        </AppText>
        <AppText variant="body">Esta lista é só sua. Se a pessoa também marcar você, os dois ficam sabendo. Para marcar alguém, use o botão do coração no perfil.</AppText>
        <ErrorLine text={action.error ?? error} />
        {data?.length === 0 && <Empty>Ninguém na lista ainda.</Empty>}
        <View>
          {data?.map((p, i) => (
            <PersonRow key={p.id} person={p} index={i} detail={p.mutual ? "♥ também marcou você!" : "ainda não sabe"}>
              <SmallButton
                label="tirar da lista"
                onPress={() =>
                  void action.run(async () => {
                    await setCrush(p.id, false);
                    await reload();
                  })
                }
              />
            </PersonRow>
          ))}
        </View>
      </Card>
    </MyPage>
  );
}
