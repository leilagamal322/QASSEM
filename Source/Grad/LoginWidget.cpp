#include "LoginWidget.h"

#include "Blueprint/WidgetTree.h"
#include "Components/Border.h"
#include "Components/Button.h"
#include "Components/CanvasPanel.h"
#include "Components/CanvasPanelSlot.h"
#include "Components/EditableTextBox.h"
#include "Components/SizeBox.h"
#include "Components/Spacer.h"
#include "Components/TextBlock.h"
#include "Components/VerticalBox.h"
#include "Components/VerticalBoxSlot.h"
#include "HttpModule.h"
#include "Interfaces/IHttpRequest.h"
#include "Interfaces/IHttpResponse.h"
#include "Kismet/GameplayStatics.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

static const FString BackendURL = TEXT("http://localhost:3000");
static const FName GameLevelName = FName(TEXT("Valley_Demonstration"));

// ---------------------------------------------------------------------------

static void AddToVBox(UVerticalBox* VBox, UWidget* Child, const FMargin& Padding)
{
	UVerticalBoxSlot* Slot = Cast<UVerticalBoxSlot>(VBox->AddChild(Child));
	if (Slot)
	{
		Slot->SetPadding(Padding);
		Slot->SetHorizontalAlignment(HAlign_Fill);
	}
}

static UTextBlock* MakeLabel(UWidgetTree* Tree, const FString& Text, int32 FontSize, const FName& Name)
{
	UTextBlock* TB = Tree->ConstructWidget<UTextBlock>(UTextBlock::StaticClass(), Name);
	TB->SetText(FText::FromString(Text));
	TB->SetColorAndOpacity(FSlateColor(FLinearColor::White));
	FSlateFontInfo Font = TB->GetFont();
	Font.Size = FontSize;
	TB->SetFont(Font);
	return TB;
}

static UButton* MakeButton(UWidgetTree* Tree, const FString& Label,
	const FLinearColor& BtnColor, const FName& Name)
{
	UButton* Btn = Tree->ConstructWidget<UButton>(UButton::StaticClass(), Name);
	Btn->SetBackgroundColor(BtnColor);

	UTextBlock* BtnText = Tree->ConstructWidget<UTextBlock>();
	BtnText->SetText(FText::FromString(Label));
	BtnText->SetColorAndOpacity(FSlateColor(FLinearColor::White));
	BtnText->SetJustification(ETextJustify::Center);
	FSlateFontInfo Font = BtnText->GetFont();
	Font.Size = 16;
	BtnText->SetFont(Font);

	Btn->AddChild(BtnText);
	return Btn;
}

static USpacer* MakeSpacer(UWidgetTree* Tree, float Height)
{
	USpacer* S = Tree->ConstructWidget<USpacer>();
	S->SetSize(FVector2D(0.f, Height));
	return S;
}

// ---------------------------------------------------------------------------
// Build the entire UI tree in C++
// ---------------------------------------------------------------------------

bool ULoginWidget::Initialize()
{
	if (!Super::Initialize()) return false;

	// Root canvas (fills the screen)
	UCanvasPanel* Root = WidgetTree->ConstructWidget<UCanvasPanel>(
		UCanvasPanel::StaticClass(), TEXT("Root"));
	WidgetTree->RootWidget = Root;

	// Dark background
	UBorder* BG = WidgetTree->ConstructWidget<UBorder>(
		UBorder::StaticClass(), TEXT("BG"));
	BG->SetBrushColor(FLinearColor(0.01f, 0.01f, 0.03f, 0.88f));
	UCanvasPanelSlot* BGSlot = Cast<UCanvasPanelSlot>(Root->AddChild(BG));
	BGSlot->SetAnchors(FAnchors(0, 0, 1, 1));
	BGSlot->SetOffsets(FMargin(0));

	// Centered form wrapper
	USizeBox* FormSize = WidgetTree->ConstructWidget<USizeBox>(
		USizeBox::StaticClass(), TEXT("FormSize"));
	FormSize->SetWidthOverride(420.f);
	UCanvasPanelSlot* FormSlot = Cast<UCanvasPanelSlot>(Root->AddChild(FormSize));
	FormSlot->SetAnchors(FAnchors(0.5f, 0.5f, 0.5f, 0.5f));
	FormSlot->SetAlignment(FVector2D(0.5f, 0.5f));
	FormSlot->SetAutoSize(true);

	// Form panel with background and padding
	UBorder* Panel = WidgetTree->ConstructWidget<UBorder>(
		UBorder::StaticClass(), TEXT("Panel"));
	Panel->SetBrushColor(FLinearColor(0.04f, 0.04f, 0.08f, 0.96f));
	Panel->SetPadding(FMargin(30.f));
	FormSize->AddChild(Panel);

	// Vertical layout
	UVerticalBox* VBox = WidgetTree->ConstructWidget<UVerticalBox>(
		UVerticalBox::StaticClass(), TEXT("VBox"));
	Panel->AddChild(VBox);

	// --- Title ---
	UTextBlock* Title = MakeLabel(WidgetTree, TEXT("LOGIN"), 28, TEXT("Title"));
	Title->SetJustification(ETextJustify::Center);
	AddToVBox(VBox, Title, FMargin(0, 0, 0, 20));

	// --- Username ---
	AddToVBox(VBox, MakeLabel(WidgetTree, TEXT("Username"), 14, TEXT("UsernameLabel")),
		FMargin(0, 0, 0, 4));

	UsernameBox = WidgetTree->ConstructWidget<UEditableTextBox>(
		UEditableTextBox::StaticClass(), TEXT("UsernameBox"));
	UsernameBox->SetHintText(FText::FromString(TEXT("Enter username")));
	AddToVBox(VBox, UsernameBox, FMargin(0, 0, 0, 12));

	// --- Password ---
	AddToVBox(VBox, MakeLabel(WidgetTree, TEXT("Password"), 14, TEXT("PasswordLabel")),
		FMargin(0, 0, 0, 4));

	PasswordBox = WidgetTree->ConstructWidget<UEditableTextBox>(
		UEditableTextBox::StaticClass(), TEXT("PasswordBox"));
	PasswordBox->SetHintText(FText::FromString(TEXT("Enter password")));
	PasswordBox->SetIsPassword(true);
	AddToVBox(VBox, PasswordBox, FMargin(0, 0, 0, 20));

	// --- Login button ---
	LoginButton = MakeButton(WidgetTree, TEXT("Login"),
		FLinearColor(0.1f, 0.4f, 0.8f, 1.f), TEXT("LoginButton"));
	AddToVBox(VBox, LoginButton, FMargin(0, 0, 0, 8));

	// --- Go to Register button ---
	GoToRegisterButton = MakeButton(WidgetTree, TEXT("Create Account"),
		FLinearColor(0.25f, 0.25f, 0.3f, 1.f), TEXT("GoToRegisterButton"));
	AddToVBox(VBox, GoToRegisterButton, FMargin(0, 0, 0, 12));

	// --- Status text ---
	StatusText = MakeLabel(WidgetTree, TEXT(""), 12, TEXT("StatusText"));
	StatusText->SetJustification(ETextJustify::Center);
	AddToVBox(VBox, StatusText, FMargin(0));

	return true;
}

// ---------------------------------------------------------------------------
// Bind button events (called when widget is added to viewport)
// ---------------------------------------------------------------------------

void ULoginWidget::NativeConstruct()
{
	Super::NativeConstruct();

	if (LoginButton)
		LoginButton->OnClicked.AddUniqueDynamic(this, &ULoginWidget::OnLoginClicked);
	if (GoToRegisterButton)
		GoToRegisterButton->OnClicked.AddUniqueDynamic(this, &ULoginWidget::OnGoToRegisterClicked);
}

// ---------------------------------------------------------------------------
// HTTP login
// ---------------------------------------------------------------------------

void ULoginWidget::OnLoginClicked()
{
	if (!UsernameBox || !PasswordBox) return;

	const FString Username = UsernameBox->GetText().ToString().TrimStartAndEnd();
	const FString Password = PasswordBox->GetText().ToString();

	if (Username.IsEmpty() || Password.IsEmpty())
	{
		SetStatus(TEXT("Username and password are required."), FColor::Red);
		return;
	}

	SetStatus(TEXT("Logging in..."), FColor::Yellow);
	LoginButton->SetIsEnabled(false);

	TSharedRef<IHttpRequest, ESPMode::ThreadSafe> Request = FHttpModule::Get().CreateRequest();
	Request->SetURL(BackendURL / TEXT("api/login"));
	Request->SetVerb(TEXT("POST"));
	Request->SetHeader(TEXT("Content-Type"), TEXT("application/json"));
	Request->SetContentAsString(FString::Printf(
		TEXT("{\"username\":\"%s\",\"password\":\"%s\"}"), *Username, *Password));

	Request->OnProcessRequestComplete().BindLambda(
		[this](FHttpRequestPtr, FHttpResponsePtr Resp, bool bSuccess)
		{
			if (LoginButton) LoginButton->SetIsEnabled(true);

			if (!bSuccess || !Resp.IsValid())
			{
				SetStatus(TEXT("Cannot reach server. Is the backend running?"), FColor::Red);
				return;
			}

			TSharedPtr<FJsonObject> Json;
			TSharedRef<TJsonReader<>> Reader =
				TJsonReaderFactory<>::Create(Resp->GetContentAsString());
			FJsonSerializer::Deserialize(Reader, Json);

			if (Resp->GetResponseCode() == 200)
			{
				SetStatus(TEXT("Login successful! Loading game..."), FColor::Green);
				FTimerHandle Handle;
				GetWorld()->GetTimerManager().SetTimer(Handle, [this]()
				{
					UGameplayStatics::OpenLevel(this, GameLevelName);
				}, 0.5f, false);
			}
			else
			{
				const FString Msg = Json.IsValid()
					? Json->GetStringField(TEXT("message"))
					: TEXT("Login failed.");
				SetStatus(Msg, FColor::Red);
			}
		});

	Request->ProcessRequest();
}

void ULoginWidget::OnGoToRegisterClicked()
{
	OnSwitchToRegister.Broadcast();
}

void ULoginWidget::SetStatus(const FString& Message, const FColor& Color)
{
	if (StatusText)
	{
		StatusText->SetText(FText::FromString(Message));
		StatusText->SetColorAndOpacity(FSlateColor(FLinearColor(Color)));
	}
}
